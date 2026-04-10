-- Drop existing CHECK constraints and recreate with expanded values
ALTER TABLE public.risks DROP CONSTRAINT IF EXISTS risks_strategic_axis_check;
ALTER TABLE public.risks ADD CONSTRAINT risks_strategic_axis_check CHECK (strategic_axis IN ('AU','UU','CNU','GI','Accès universel','Usage universel','Compétence numérique universelle','Gouvernance interne'));

ALTER TABLE public.risks DROP CONSTRAINT IF EXISTS risks_responsible_direction_check;
ALTER TABLE public.risks ADD CONSTRAINT risks_responsible_direction_check CHECK (responsible_direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRH','DRHC','PMO','Audit interne','Contrôle Interne-Qualité','DDIR, DSIS','DDIR, DTDI','DSIS, DDIR','DSIS, DDIR, DTDI'));