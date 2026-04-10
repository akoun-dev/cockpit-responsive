import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { toast } from 'sonner';
import type { KpiAlert, AlertType, UserRole } from '@/types';
import type { Database } from '@/integrations/supabase/types';

type KpiAlertRow = Database['public']['Tables']['kpi_alerts']['Row'];

function mapAlert(row: {
  id: string;
  kpi_code: string;
  kpi_label: string;
  alert_type: string;
  message: string;
  is_read: boolean;
  created_at: string;
  target_profile: string;
}): KpiAlert {
  return {
    id: row.id,
    kpiCode: row.kpi_code,
    kpiLabel: row.kpi_label,
    alertType: row.alert_type as AlertType,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
    targetProfile: row.target_profile as UserRole,
  };
}

export function useAlerts() {
  const { user, setAlerts, markAlertRead: markReadInStore } = useAppStore();

  // Load initial alerts
  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data } = await supabase
        .from('kpi_alerts')
        .select('*')
        .eq('is_read', false)
        .order('created_at', { ascending: false });

      if (data) {
        setAlerts(data.map(mapAlert));
      }
    };

    load();
  }, [user, setAlerts]);

  // Subscribe to realtime inserts
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('kpi_alerts_realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'kpi_alerts' },
        (payload) => {
          const newAlert = mapAlert(payload.new as KpiAlertRow);
          if (newAlert.targetProfile === user.role) {
            useAppStore.setState((s) => ({
              alerts: [newAlert, ...s.alerts],
              unreadCount: s.unreadCount + 1,
            }));
            toast.warning(newAlert.message, { duration: 5000 });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Persist mark-as-read
  const markRead = useCallback(
    async (id: string) => {
      markReadInStore(id);
      await supabase
        .from('kpi_alerts')
        .update({ is_read: true })
        .eq('id', id);
    },
    [markReadInStore]
  );

  return { markRead };
}
