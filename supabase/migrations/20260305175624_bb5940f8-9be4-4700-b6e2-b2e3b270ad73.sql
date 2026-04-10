
-- Trigger to generate kpi_alerts when a decision status changes
CREATE OR REPLACE FUNCTION public.generate_decision_status_alert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Only fire when status actually changes
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Notify admin
    INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
    VALUES (
      'DEC-' || LEFT(NEW.id::text, 8),
      'Décision: ' || LEFT(NEW.problem, 60),
      'decision_status',
      'admin',
      'La décision "' || LEFT(NEW.problem, 80) || '" est passée de "' || COALESCE(OLD.status, 'N/A') || '" à "' || NEW.status || '".'
    );
    -- Notify DG
    INSERT INTO public.kpi_alerts (kpi_code, kpi_label, alert_type, target_profile, message)
    VALUES (
      'DEC-' || LEFT(NEW.id::text, 8),
      'Décision: ' || LEFT(NEW.problem, 60),
      'decision_status',
      'dg',
      'La décision "' || LEFT(NEW.problem, 80) || '" est passée de "' || COALESCE(OLD.status, 'N/A') || '" à "' || NEW.status || '".'
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_decision_status_alert
AFTER UPDATE ON public.pending_decisions
FOR EACH ROW
EXECUTE FUNCTION public.generate_decision_status_alert();
