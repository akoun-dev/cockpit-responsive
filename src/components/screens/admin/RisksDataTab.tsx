import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const COLUMNS: ColumnDef[] = [
  { key: 'reference', label: 'Référence', type: 'text', required: true },
  { key: 'name', label: 'Risque', type: 'text', required: true, truncate: true },
  { key: 'macro_processus', label: 'Macro-processus', type: 'select', options: [
    { value: 'Management', label: 'Management' }, { value: 'Support', label: 'Support' }, { value: 'Métier', label: 'Métier' },
  ]},
  { key: 'processus', label: 'Processus', type: 'text' },
  { key: 'category', label: 'Catégorie', type: 'select', required: true, options: [
    { value: 'strategique', label: 'Stratégique' }, { value: 'operationnel', label: 'Opérationnel' },
    { value: 'financier', label: 'Financier' }, { value: 'technologique', label: 'Technologique' },
    { value: 'conformite', label: 'Conformité' },
  ]},
  { key: 'sub_category', label: 'Sous-catégorie', type: 'text' },
  { key: 'criticality_label', label: 'Criticité brute', type: 'select', options: [
    { value: 'Critique', label: 'Critique' }, { value: 'Majeur', label: 'Majeur' },
    { value: 'Modéré', label: 'Modéré' }, { value: 'Mineur', label: 'Mineur' },
  ]},
  { key: 'dmr_score', label: 'Score DMR', type: 'number' },
  { key: 'dmr_label', label: 'Label DMR', type: 'select', options: [
    { value: 'Insatisfaisant', label: 'Insatisfaisant' }, { value: 'Peu satisfaisant', label: 'Peu satisfaisant' },
    { value: 'Globalement satisfaisant', label: 'Globalement satisfaisant' }, { value: 'Satisfaisant', label: 'Satisfaisant' },
  ]},
  { key: 'residual_criticality_label', label: 'Criticité résiduelle', type: 'select', options: [
    { value: 'Critique', label: 'Critique' }, { value: 'Majeur', label: 'Majeur' },
    { value: 'Modéré', label: 'Modéré' }, { value: 'Mineur', label: 'Mineur' },
  ]},
  { key: 'responsible_direction', label: 'Direction', type: 'text' },
  { key: 'action_plan_kpmg', label: 'Plan d\'action KPMG', type: 'textarea', hidden: true },
  { key: 'action_deadline', label: 'Échéance', type: 'date', hidden: true },
  { key: 'action_responsible', label: 'Responsable action', type: 'text', hidden: true },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'actif', options: [
    { value: 'actif', label: 'Actif' }, { value: 'mitigated', label: 'Mitigé' },
    { value: 'accepted', label: 'Accepté' }, { value: 'closed', label: 'Clos' },
  ]},
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
  { key: 'risk_factors', label: 'Facteurs de risque', type: 'textarea', hidden: true },
  { key: 'consequences', label: 'Conséquences', type: 'textarea', hidden: true },
];

export function RisksDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const { data: rows } = await supabase.from('risks').select('*').order('reference');
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  return (
    <GenericDataTable
      title="Registre des risques KPMG"
      tableName="risks"
      columns={COLUMNS}
      data={data}
      loading={loading}
      onRefresh={fetch}
      canDelete
    />
  );
}
