import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const AXIS_COLUMNS: ColumnDef[] = [
  { key: 'display_order', label: 'Ordre', type: 'number', required: true },
  { key: 'name', label: 'Nom du pilier', type: 'text', required: true },
  { key: 'code', label: 'Code', type: 'select', required: true, options: [
    { value: 'AU', label: 'AU' }, { value: 'UU', label: 'UU' },
    { value: 'CNU', label: 'CNU' }, { value: 'GI', label: 'GI' },
  ]},
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
  { key: 'icon', label: 'Icône (emoji)', type: 'text' },
  { key: 'current_value', label: 'Valeur actuelle', type: 'number', defaultValue: 0 },
  { key: 'target_value', label: 'Cible', type: 'number', defaultValue: 100 },
];

const OBJ_COLUMNS: ColumnDef[] = [
  { key: 'axis', label: 'Axe (1-4)', type: 'number', required: true },
  { key: 'objective_label', label: 'Objectif', type: 'text', required: true, truncate: true },
  { key: 'current_value', label: 'Actuel', type: 'text' },
  { key: 'target_2030', label: 'Cible 2030', type: 'text' },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'en_cours', options: [
    { value: 'en_cours', label: 'En cours' }, { value: 'atteint', label: 'Atteint' },
    { value: 'en_retard', label: 'En retard' }, { value: 'non_demarre', label: 'Non démarré' },
  ]},
];

export function StrategicDataTab() {
  const [axes, setAxes] = useState<Record<string, unknown>[]>([]);
  const [objectives, setObjectives] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    const [a, o] = await Promise.all([
      supabase.from('strategic_axes').select('*').order('display_order'),
      supabase.from('strategic_objectives').select('*').order('axis').order('objective_label'),
    ]);
    setAxes((a.data ?? []) as Record<string, unknown>[]);
    setObjectives((o.data ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  return (
    <div className="space-y-6">
      <GenericDataTable
        title="Piliers Stratégiques"
        tableName="strategic_axes"
        columns={AXIS_COLUMNS}
        data={axes}
        loading={loading}
        onRefresh={fetchAll}
      />
      <GenericDataTable
        title="Objectifs Stratégiques"
        tableName="strategic_objectives"
        columns={OBJ_COLUMNS}
        data={objectives}
        loading={loading}
        onRefresh={fetchAll}
      />
    </div>
  );
}
