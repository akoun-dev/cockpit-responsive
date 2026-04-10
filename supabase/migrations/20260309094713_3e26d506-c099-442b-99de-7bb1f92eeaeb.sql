
-- Step 1: Fix category constraint to accept OHADA values
ALTER TABLE public.governance_ratios DROP CONSTRAINT governance_ratios_category_check;
ALTER TABLE public.governance_ratios ADD CONSTRAINT governance_ratios_category_check
  CHECK (category IN ('liquidite', 'solvabilite', 'endettement', 'rentabilite', 'couverture', 'OHADA', 'Conformité OHADA'));

-- Step 2: Add unique constraint on code
ALTER TABLE public.governance_ratios ADD CONSTRAINT governance_ratios_code_unique UNIQUE (code);
