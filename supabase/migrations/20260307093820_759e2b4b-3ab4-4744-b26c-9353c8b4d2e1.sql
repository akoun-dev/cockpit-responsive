ALTER TABLE public.risks DROP CONSTRAINT risks_responsible_direction_check;
ALTER TABLE public.risks ADD CONSTRAINT risks_responsible_direction_check CHECK (responsible_direction = ANY (ARRAY['DG','DTDI','DSIS','DDIR','DJMG','DFC','DRH','DRHC','PMO']));

ALTER TABLE public.risks DROP CONSTRAINT risks_category_check;
ALTER TABLE public.risks ADD CONSTRAINT risks_category_check CHECK (category = ANY (ARRAY['strategique','operationnel','financier','conformite','technologique','humain','externe','fournisseur','calendaire','organisationnel']));

ALTER TABLE public.risks DROP CONSTRAINT risks_status_check;
ALTER TABLE public.risks ADD CONSTRAINT risks_status_check CHECK (status = ANY (ARRAY['identified','assessed','mitigated','accepted','closed','actif']));