import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to persist the order of KPI cards / widgets on a given screen+tab.
 * Falls back to the default order if no user preference is saved.
 */
export function useScreenLayout(screenId: string, tabId: string, defaultOrder: string[]) {
  const [order, setOrder] = useState<string[]>(defaultOrder);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;
      if (!userId || cancelled) { setLoaded(true); return; }

      const { data } = await supabase
        .from('screen_layouts')
        .select('item_order')
        .eq('user_id', userId)
        .eq('screen_id', screenId)
        .eq('tab_id', tabId)
        .maybeSingle();

      if (!cancelled) {
        if (data?.item_order?.length) {
          // Merge: saved order first, then any new items not yet saved
          const saved = data.item_order as string[];
          const merged = [
            ...saved.filter((id) => defaultOrder.includes(id)),
            ...defaultOrder.filter((id) => !saved.includes(id)),
          ];
          setOrder(merged);
        }
        setLoaded(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [screenId, tabId, defaultOrder.join(',')]);

  const reorder = useCallback(async (newOrder: string[]) => {
    setOrder(newOrder);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) return;

    await supabase.from('screen_layouts').upsert(
      {
        user_id: userId,
        screen_id: screenId,
        tab_id: tabId,
        item_order: newOrder,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,screen_id,tab_id' }
    );
  }, [screenId, tabId]);

  const resetOrder = useCallback(() => {
    setOrder(defaultOrder);
    // Also clear from DB
    supabase.auth.getUser().then(({ data: authData }) => {
      const userId = authData?.user?.id;
      if (!userId) return;
      supabase.from('screen_layouts')
        .delete()
        .eq('user_id', userId)
        .eq('screen_id', screenId)
        .eq('tab_id', tabId)
        .then(() => {});
    });
  }, [screenId, tabId, defaultOrder]);

  return { order, reorder, resetOrder, loaded };
}
