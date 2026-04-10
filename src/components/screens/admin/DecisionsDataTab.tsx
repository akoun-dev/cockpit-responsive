import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const COLUMNS: ColumnDef[] = [
  { key: 'problem', label: 'Problème', type: 'textarea', required: true, truncate: true },
  { key: 'recommendation', label: 'Recommandation', type: 'textarea', required: true, hidden: true },
  { key: 'situation', label: 'Contexte', type: 'textarea', required: true, hidden: true },
  { key: 'priority', label: 'Priorité', type: 'select', defaultValue: 'medium', options: [
    { value: 'critical', label: 'Critique' }, { value: 'high', label: 'Haute' }, { value: 'medium', label: 'Moyenne' },
  ]},
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'pending', options: [
    { value: 'pending', label: 'En attente' }, { value: 'approved', label: 'Approuvé' },
    { value: 'deferred', label: 'Reporté' }, { value: 'rejected', label: 'Rejeté' },
  ]},
  { key: 'strategic_axis', label: 'Axe stratégique', type: 'text', required: true },
  { key: 'responsible_name', label: 'Responsable', type: 'text', required: true },
  { key: 'responsible_role', label: 'Rôle responsable', type: 'text', required: true },
  { key: 'deadline', label: 'Échéance', type: 'text', required: true },
  { key: 'impact_delay', label: 'Impact délai', type: 'textarea', required: true, hidden: true },
  { key: 'impact_budget', label: 'Impact budget', type: 'textarea', required: true, hidden: true },
  { key: 'impact_objectives', label: 'Impact objectifs', type: 'textarea', required: true, hidden: true },
  { key: 'residual_risks', label: 'Risques résiduels', type: 'textarea', required: true, hidden: true },
  { key: 'next_review', label: 'Prochaine revue', type: 'text', required: true, hidden: true },
  { key: 'processing_notes', label: 'Notes de traitement', type: 'textarea', hidden: true },
];

export function DecisionsDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const { data: rows } = await supabase.from('pending_decisions').select('*').order('created_at', { ascending: false });
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  return (
    <GenericDataTable
      title="Décisions stratégiques"
      tableName="pending_decisions"
      columns={COLUMNS}
      data={data}
      loading={loading}
      onRefresh={fetch}
    />
  );
}
