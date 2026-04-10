import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';

type UserPrefRow = Tables<'user_preferences'>;

export interface UserPreferences {
  theme: string;
  accent_color: string;
  language: string;
  notif_alertes_critiques: boolean;
  notif_approbations: boolean;
  notif_mises_a_jour: boolean;
  notif_newsletters: boolean;
  notif_email: boolean;
  notif_sms: boolean;
  notif_push: boolean;
  default_screen: string;
  date_format: string;
}

const DEFAULTS: UserPreferences = {
  theme: 'light',
  accent_color: 'blue',
  language: 'fr',
  notif_alertes_critiques: true,
  notif_approbations: true,
  notif_mises_a_jour: true,
  notif_newsletters: false,
  notif_email: true,
  notif_sms: true,
  notif_push: true,
  default_screen: 'accueil',
  date_format: 'DD/MM/YYYY',
};

function rowToPrefs(row: UserPrefRow): UserPreferences {
  return {
    theme: row.theme ?? DEFAULTS.theme,
    accent_color: row.accent_color ?? DEFAULTS.accent_color,
    language: row.language ?? DEFAULTS.language,
    notif_alertes_critiques: row.notif_alertes_critiques ?? DEFAULTS.notif_alertes_critiques,
    notif_approbations: row.notif_approbations ?? DEFAULTS.notif_approbations,
    notif_mises_a_jour: row.notif_mises_a_jour ?? DEFAULTS.notif_mises_a_jour,
    notif_newsletters: row.notif_newsletters ?? DEFAULTS.notif_newsletters,
    notif_email: row.notif_email ?? DEFAULTS.notif_email,
    notif_sms: row.notif_sms ?? DEFAULTS.notif_sms,
    notif_push: row.notif_push ?? DEFAULTS.notif_push,
    default_screen: row.default_screen ?? DEFAULTS.default_screen,
    date_format: row.date_format ?? DEFAULTS.date_format,
  };
}

export function useUserPreferences() {
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestPrefsRef = useRef<UserPreferences>(DEFAULTS);

  useEffect(() => {
    loadPrefs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadPrefs() {
    setLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) { setLoading(false); return; }

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) { console.error('load prefs error', error); setLoading(false); return; }

    if (data) {
      const loaded = rowToPrefs(data);
      setPrefs(loaded);
      latestPrefsRef.current = loaded;
    } else {
      await supabase.from('user_preferences').insert({
        user_id: userId,
        ...DEFAULTS,
      });
    }
    setLoading(false);
  }

  const persistPrefs = useCallback(async (updated: UserPreferences) => {
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) return;

    const { error } = await supabase
      .from('user_preferences')
      .update({
        ...updated,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    if (error) {
      console.error('save prefs error', error);
      toast.error('Erreur lors de la sauvegarde');
    }
  }, []);

  const updatePrefs = useCallback((partial: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      latestPrefsRef.current = next;

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        persistPrefs(latestPrefsRef.current);
      }, 300);

      return next;
    });
  }, [persistPrefs]);

  return { prefs, loading, updatePrefs };
}
