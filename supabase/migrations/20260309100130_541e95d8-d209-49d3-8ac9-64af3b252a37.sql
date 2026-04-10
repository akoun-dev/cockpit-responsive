-- Expand screen check to include all KPI-producing screens
ALTER TABLE public.kpi_values DROP CONSTRAINT kpi_values_screen_check;
ALTER TABLE public.kpi_values ADD CONSTRAINT kpi_values_screen_check 
  CHECK (screen = ANY (ARRAY[
    'accueil', 'gouvernance', 'finance', 'operationnel', 'rh', 'risque', 'pta',
    'processus_p2p', 'projets', 'cartographie', 'audit'
  ]));

-- Update validation trigger to allow negative percentages (e.g. -100% growth)
CREATE OR REPLACE FUNCTION public.validate_kpi_values()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.unit = '%' AND NEW.value_num IS NOT NULL THEN
    IF NEW.value_num < -200 OR NEW.value_num > 200 THEN
      RAISE EXCEPTION 'KPI %% value must be between -200 and 200, got %', NEW.value_num;
    END IF;
  END IF;

  IF NEW.status NOT IN ('green', 'orange', 'red', 'neutral') THEN
    RAISE EXCEPTION 'Invalid KPI status: %', NEW.status;
  END IF;

  IF NEW.period_year < 2020 OR NEW.period_year > 2035 THEN
    RAISE EXCEPTION 'KPI period_year must be between 2020 and 2035, got %', NEW.period_year;
  END IF;

  IF NEW.period_quarter IS NOT NULL AND (NEW.period_quarter < 1 OR NEW.period_quarter > 4) THEN
    RAISE EXCEPTION 'KPI period_quarter must be between 1 and 4, got %', NEW.period_quarter;
  END IF;

  IF NEW.period_month IS NOT NULL AND (NEW.period_month < 1 OR NEW.period_month > 12) THEN
    RAISE EXCEPTION 'KPI period_month must be between 1 and 12, got %', NEW.period_month;
  END IF;

  RETURN NEW;
END;
$function$;