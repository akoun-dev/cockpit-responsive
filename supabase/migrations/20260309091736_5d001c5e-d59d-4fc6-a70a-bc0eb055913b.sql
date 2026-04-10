
-- Create a DB function that checks for stale data (no sync in 7+ days)
-- and inserts alerts into kpi_alerts table
CREATE OR REPLACE FUNCTION public.check_stale_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  last_sync_at timestamptz;
  hours_since_sync numeric;
  alert_exists boolean;
BEGIN
  -- Get last successful sync
  SELECT completed_at INTO last_sync_at
  FROM public.d365_sync_history
  WHERE status = 'success' AND completed_at IS NOT NULL
  ORDER BY completed_at DESC
  LIMIT 1;

  -- If no sync ever or last sync > 7 days ago
  IF last_sync_at IS NULL OR (EXTRACT(EPOCH FROM (now() - last_sync_at)) / 3600) > 168 THEN
    hours_since_sync := CASE
      WHEN last_sync_at IS NULL THEN 999
      ELSE ROUND(EXTRACT(EPOCH FROM (now() - last_sync_at)) / 3600)
    END;

    -- Check if we already have an unread alert for this
    SELECT EXISTS (
      SELECT 1 FROM public.kpi_alerts
      WHERE kpi_code = 'SYS_STALE_DATA'
        AND is_read = false
        AND created_at > now() - interval '24 hours'
    ) INTO alert_exists;

    IF NOT alert_exists THEN
      -- Alert admin
      INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
      VALUES (
        'SYS_STALE_DATA',
        'Données obsolètes',
        'valeur_manquante',
        'admin',
        'Aucune synchronisation réussie depuis ' || hours_since_sync || ' heures. Les données affichées peuvent être obsolètes.'
      );
      -- Alert DG
      INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
      VALUES (
        'SYS_STALE_DATA',
        'Données obsolètes',
        'valeur_manquante',
        'dg',
        'Aucune synchronisation réussie depuis ' || hours_since_sync || ' heures. Les données affichées peuvent être obsolètes.'
      );
      -- Alert PMO
      INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
      VALUES (
        'SYS_STALE_DATA',
        'Données obsolètes',
        'valeur_manquante',
        'pmo',
        'Aucune synchronisation réussie depuis ' || hours_since_sync || ' heures. Les données affichées peuvent être obsolètes.'
      );
    END IF;
  END IF;
END;
$$;

-- Create a cron-compatible wrapper that can be called via pg_cron or edge function
-- For now, we also add an RLS policy so the function can insert alerts
-- (it uses SECURITY DEFINER so it bypasses RLS, but we ensure it exists)
