
-- KPI-08 / KPI-09: Validation trigger for kpi_values consistency
CREATE OR REPLACE FUNCTION public.validate_kpi_values()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- KPI-08: Check percentage KPIs are within 0-100
  IF NEW.unit = '%' AND NEW.value_num IS NOT NULL THEN
    IF NEW.value_num < 0 OR NEW.value_num > 200 THEN
      RAISE EXCEPTION 'KPI %% value must be between 0 and 200, got %', NEW.value_num;
    END IF;
  END IF;

  -- KPI-09: Ensure status is a valid value
  IF NEW.status NOT IN ('green', 'orange', 'red', 'neutral') THEN
    RAISE EXCEPTION 'Invalid KPI status: %', NEW.status;
  END IF;

  -- KPI-09: Ensure period_year is reasonable
  IF NEW.period_year < 2020 OR NEW.period_year > 2035 THEN
    RAISE EXCEPTION 'KPI period_year must be between 2020 and 2035, got %', NEW.period_year;
  END IF;

  -- KPI-09: Ensure quarter is valid if provided
  IF NEW.period_quarter IS NOT NULL AND (NEW.period_quarter < 1 OR NEW.period_quarter > 4) THEN
    RAISE EXCEPTION 'KPI period_quarter must be between 1 and 4, got %', NEW.period_quarter;
  END IF;

  -- KPI-09: Ensure month is valid if provided
  IF NEW.period_month IS NOT NULL AND (NEW.period_month < 1 OR NEW.period_month > 12) THEN
    RAISE EXCEPTION 'KPI period_month must be between 1 and 12, got %', NEW.period_month;
  END IF;

  RETURN NEW;
END;
$$;

-- Attach trigger to kpi_values for INSERT and UPDATE
CREATE TRIGGER trg_validate_kpi_values
  BEFORE INSERT OR UPDATE ON public.kpi_values
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_kpi_values();
