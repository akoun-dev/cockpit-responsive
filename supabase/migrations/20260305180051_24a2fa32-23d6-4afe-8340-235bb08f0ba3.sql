
-- Audit trail table
CREATE TABLE public.audit_trail (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
  changed_by uuid,
  changed_at timestamptz NOT NULL DEFAULT now(),
  old_values jsonb,
  new_values jsonb,
  changed_fields text[]
);

ALTER TABLE public.audit_trail ENABLE ROW LEVEL SECURITY;

-- Readable by admin/pmo, no direct writes from client
CREATE POLICY "audit_read_admin_pmo" ON public.audit_trail
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) IN ('admin', 'pmo', 'dg'));

-- Trigger function for kpi_values
CREATE OR REPLACE FUNCTION public.audit_kpi_values_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  changed text[] := '{}';
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.value_num IS DISTINCT FROM NEW.value_num THEN changed := changed || 'value_num'; END IF;
    IF OLD.value_text IS DISTINCT FROM NEW.value_text THEN changed := changed || 'value_text'; END IF;
    IF OLD.target_num IS DISTINCT FROM NEW.target_num THEN changed := changed || 'target_num'; END IF;
    IF OLD.status IS DISTINCT FROM NEW.status THEN changed := changed || 'status'; END IF;
    IF OLD.notes IS DISTINCT FROM NEW.notes THEN changed := changed || 'notes'; END IF;

    IF array_length(changed, 1) > 0 THEN
      INSERT INTO public.audit_trail (table_name, record_id, action, changed_by, old_values, new_values, changed_fields)
      VALUES (
        'kpi_values',
        NEW.id,
        'UPDATE',
        auth.uid(),
        jsonb_build_object(
          'kpi_code', OLD.kpi_code,
          'kpi_label', OLD.kpi_label,
          'value_num', OLD.value_num,
          'value_text', OLD.value_text,
          'target_num', OLD.target_num,
          'status', OLD.status,
          'notes', OLD.notes
        ),
        jsonb_build_object(
          'kpi_code', NEW.kpi_code,
          'kpi_label', NEW.kpi_label,
          'value_num', NEW.value_num,
          'value_text', NEW.value_text,
          'target_num', NEW.target_num,
          'status', NEW.status,
          'notes', NEW.notes
        ),
        changed
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_kpi_values
AFTER UPDATE ON public.kpi_values
FOR EACH ROW
EXECUTE FUNCTION public.audit_kpi_values_changes();

-- Trigger function for pending_decisions
CREATE OR REPLACE FUNCTION public.audit_pending_decisions_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  changed text[] := '{}';
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status IS DISTINCT FROM NEW.status THEN changed := changed || 'status'; END IF;
    IF OLD.priority IS DISTINCT FROM NEW.priority THEN changed := changed || 'priority'; END IF;
    IF OLD.processing_notes IS DISTINCT FROM NEW.processing_notes THEN changed := changed || 'processing_notes'; END IF;

    IF array_length(changed, 1) > 0 THEN
      INSERT INTO public.audit_trail (table_name, record_id, action, changed_by, old_values, new_values, changed_fields)
      VALUES (
        'pending_decisions',
        NEW.id,
        'UPDATE',
        auth.uid(),
        jsonb_build_object(
          'problem', OLD.problem,
          'status', OLD.status,
          'priority', OLD.priority,
          'processing_notes', OLD.processing_notes
        ),
        jsonb_build_object(
          'problem', NEW.problem,
          'status', NEW.status,
          'priority', NEW.priority,
          'processing_notes', NEW.processing_notes
        ),
        changed
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_audit_pending_decisions
AFTER UPDATE ON public.pending_decisions
FOR EACH ROW
EXECUTE FUNCTION public.audit_pending_decisions_changes();
