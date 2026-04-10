
DROP TRIGGER IF EXISTS trg_audit_kpi_values ON public.kpi_values;
DROP TRIGGER IF EXISTS trg_audit_pending_decisions ON public.pending_decisions;
DROP TRIGGER IF EXISTS trg_red_alert ON public.kpi_values;
DROP TRIGGER IF EXISTS trg_decision_status_alert ON public.pending_decisions;
DROP TRIGGER IF EXISTS trg_kpi_values_updated_at ON public.kpi_values;
DROP TRIGGER IF EXISTS trg_pending_decisions_updated_at ON public.pending_decisions;

CREATE TRIGGER trg_audit_kpi_values
  AFTER UPDATE ON public.kpi_values
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_kpi_values_changes();

CREATE TRIGGER trg_audit_pending_decisions
  AFTER UPDATE ON public.pending_decisions
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_pending_decisions_changes();

CREATE TRIGGER trg_red_alert
  AFTER UPDATE ON public.kpi_values
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_red_alert();

CREATE TRIGGER trg_decision_status_alert
  AFTER UPDATE ON public.pending_decisions
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_decision_status_alert();

CREATE TRIGGER trg_kpi_values_updated_at
  BEFORE UPDATE ON public.kpi_values
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_pending_decisions_updated_at
  BEFORE UPDATE ON public.pending_decisions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
