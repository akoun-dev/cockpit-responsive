INSERT INTO kpi_values (kpi_code, kpi_label, screen, category, value_num, target_num, unit, status, period_year, source, notes)
VALUES
  ('RH_RATIO_PERS_CA', 'Ratio charges de personnel / CA', 'rh', 'Coûts RH', NULL, 35, '%', 'neutral', 2026, 'DFC', 'Indicateur CDC — à renseigner par la DFC'),
  ('RH_OBJ_DIR', 'Taux de réalisation des objectifs par direction', 'rh', 'Performance', NULL, 90, '%', 'neutral', 2026, 'Directions', 'Indicateur CDC — moyenne des directions')
ON CONFLICT DO NOTHING;