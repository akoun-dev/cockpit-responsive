ALTER TABLE public.risks ALTER COLUMN probability_level TYPE numeric USING probability_level::numeric;
ALTER TABLE public.risks ALTER COLUMN impact_level TYPE numeric USING impact_level::numeric;
ALTER TABLE public.risks ALTER COLUMN gross_risk_score TYPE numeric USING gross_risk_score::numeric;
ALTER TABLE public.risks ALTER COLUMN control_effectiveness TYPE numeric USING control_effectiveness::numeric;
ALTER TABLE public.risks ALTER COLUMN residual_risk_score TYPE numeric USING residual_risk_score::numeric;