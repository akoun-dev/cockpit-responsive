
CREATE OR REPLACE FUNCTION public.generate_red_alert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'red' AND (OLD.status IS NULL OR OLD.status <> 'red') THEN
    INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
    VALUES (
      NEW.kpi_code,
      NEW.kpi_label,
      'red_status',
      'admin',
      'Le KPI "' || NEW.kpi_label || '" (' || NEW.kpi_code || ') est passé en statut rouge.'
    );
    -- Also alert PMO
    INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
    VALUES (
      NEW.kpi_code,
      NEW.kpi_label,
      'red_status',
      'pmo',
      'Le KPI "' || NEW.kpi_label || '" (' || NEW.kpi_code || ') est passé en statut rouge.'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_kpi_red_alert
AFTER INSERT OR UPDATE OF status ON public.kpi_values
FOR EACH ROW
EXECUTE FUNCTION public.generate_red_alert();
