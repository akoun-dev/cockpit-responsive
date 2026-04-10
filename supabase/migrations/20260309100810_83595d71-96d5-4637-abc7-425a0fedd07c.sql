
-- Add new columns to p2p_timeline for extended pipeline
ALTER TABLE public.p2p_timeline
  ADD COLUMN IF NOT EXISTS eb_number text,
  ADD COLUMN IF NOT EXISTS eb_emission_date date,
  ADD COLUMN IF NOT EXISTS eb_reception_djmg_date date,
  ADD COLUMN IF NOT EXISTS eb_reception_sapm_date date,
  ADD COLUMN IF NOT EXISTS eb_affectation_acheteur_date date,
  ADD COLUMN IF NOT EXISTS acheteur text,
  ADD COLUMN IF NOT EXISTS type_achat text,
  ADD COLUMN IF NOT EXISTS bc_number text,
  ADD COLUMN IF NOT EXISTS bc_signature_date date,
  ADD COLUMN IF NOT EXISTS eb_cloture boolean DEFAULT false;
