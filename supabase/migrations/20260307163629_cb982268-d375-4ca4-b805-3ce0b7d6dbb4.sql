
-- Drop the old restrictive CHECK constraint on alert_type
ALTER TABLE kpi_alerts DROP CONSTRAINT IF EXISTS kpi_alerts_alert_type_check;

-- Add a new CHECK constraint that includes all valid alert types
ALTER TABLE kpi_alerts ADD CONSTRAINT kpi_alerts_alert_type_check
CHECK (alert_type IN ('seuil_depasse', 'valeur_manquante', 'echeance_proche', 'tendance_negative', 'red_status', 'decision_status'));
