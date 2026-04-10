
-- Add KPMG-aligned columns to risks table
ALTER TABLE public.risks
  ADD COLUMN IF NOT EXISTS macro_processus text,
  ADD COLUMN IF NOT EXISTS processus text,
  ADD COLUMN IF NOT EXISTS sub_category text,
  ADD COLUMN IF NOT EXISTS risk_factors text,
  ADD COLUMN IF NOT EXISTS consequences text,
  ADD COLUMN IF NOT EXISTS criticality_label text,
  ADD COLUMN IF NOT EXISTS control_1_label text,
  ADD COLUMN IF NOT EXISTS control_1_effectiveness numeric,
  ADD COLUMN IF NOT EXISTS control_2_label text,
  ADD COLUMN IF NOT EXISTS control_2_effectiveness numeric,
  ADD COLUMN IF NOT EXISTS control_3_label text,
  ADD COLUMN IF NOT EXISTS control_3_effectiveness numeric,
  ADD COLUMN IF NOT EXISTS dmr_score numeric,
  ADD COLUMN IF NOT EXISTS dmr_label text,
  ADD COLUMN IF NOT EXISTS residual_probability numeric,
  ADD COLUMN IF NOT EXISTS residual_impact numeric,
  ADD COLUMN IF NOT EXISTS residual_criticality_label text,
  ADD COLUMN IF NOT EXISTS action_plan_kpmg text,
  ADD COLUMN IF NOT EXISTS action_deadline date,
  ADD COLUMN IF NOT EXISTS action_responsible text;
