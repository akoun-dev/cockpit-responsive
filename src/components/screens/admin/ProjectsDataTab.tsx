import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const COLUMNS: ColumnDef[] = [
  { key: 'code', label: 'Code', type: 'text' },
  { key: 'name', label: 'Nom du projet', type: 'text', required: true, truncate: true },
  { key: 'direction', label: 'Direction', type: 'text' },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'en_cours', options: [
    { value: 'en_cours', label: 'En cours' }, { value: 'termine', label: 'Terminé' },
    { value: 'suspendu', label: 'Suspendu' }, { value: 'annule', label: 'Annulé' },
    { value: 'planifie', label: 'Planifié' },
  ]},
  { key: 'progress', label: 'Avancement (%)', type: 'number', defaultValue: 0 },
  { key: 'budget', label: 'Budget (FCFA)', type: 'number', defaultValue: 0 },
  { key: 'budget_consumed', label: 'Budget consommé', type: 'number', defaultValue: 0, hidden: true },
  { key: 'manager', label: 'Chef de projet', type: 'text' },
  { key: 'start_date', label: 'Début', type: 'date', hidden: true },
  { key: 'end_date', label: 'Fin', type: 'date', hidden: true },
  { key: 'priority', label: 'Priorité', type: 'select', defaultValue: 'medium', options: [
    { value: 'high', label: 'Haute' }, { value: 'medium', label: 'Moyenne' }, { value: 'low', label: 'Basse' },
  ]},
  { key: 'risk_level', label: 'Niveau risque', type: 'select', defaultValue: 'low', hidden: true, options: [
    { value: 'high', label: 'Élevé' }, { value: 'medium', label: 'Moyen' }, { value: 'low', label: 'Faible' },
  ]},
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
];

export function ProjectsDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const { data: rows } = await supabase.from('projects').select('*').order('name');
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  return (
    <GenericDataTable
      title="Projets"
      tableName="projects"
      columns={COLUMNS}
      data={data}
      loading={loading}
      onRefresh={fetch}
      canDelete
    />
  );
}
