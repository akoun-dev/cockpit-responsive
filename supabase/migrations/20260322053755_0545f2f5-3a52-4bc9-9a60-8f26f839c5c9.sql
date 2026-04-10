CREATE OR REPLACE FUNCTION public.reject_pre_2026()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_TABLE_NAME = 'kpi_values' THEN
    IF NEW.period_year < 2026 THEN
      RAISE EXCEPTION 'Données antérieures à 2026 non autorisées (period_year=%)', NEW.period_year;
    END IF;
  ELSE
    IF NEW.year < 2026 THEN
      RAISE EXCEPTION 'Données antérieures à 2026 non autorisées (year=%)', NEW.year;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reject_pre_2026_kpi_values
  BEFORE INSERT OR UPDATE ON kpi_values
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_budget_lines
  BEFORE INSERT OR UPDATE ON budget_lines
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_budgets
  BEFORE INSERT OR UPDATE ON budgets
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_direction_budgets
  BEFORE INSERT OR UPDATE ON direction_budgets
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_employee_stats
  BEFORE INSERT OR UPDATE ON employee_stats
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_governance_ratios
  BEFORE INSERT OR UPDATE ON governance_ratios
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_operational_indicators
  BEFORE INSERT OR UPDATE ON operational_indicators
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();

CREATE TRIGGER trg_reject_pre_2026_hr_training
  BEFORE INSERT OR UPDATE ON hr_training
  FOR EACH ROW EXECUTE FUNCTION reject_pre_2026();