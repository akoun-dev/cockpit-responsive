import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const COLUMNS: ColumnDef[] = [
  { key: 'kpi_code', label: 'Code KPI', type: 'text', required: true },
  { key: 'kpi_label', label: 'Libellé', type: 'text', required: true, truncate: true },
  { key: 'value_num', label: 'Valeur', type: 'number' },
  { key: 'value_text', label: 'Valeur texte', type: 'text', hidden: true },
  { key: 'target_num', label: 'Cible', type: 'number' },
  { key: 'target_text', label: 'Cible texte', type: 'text', hidden: true },
  { key: 'unit', label: 'Unité', type: 'text', defaultValue: '%' },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'neutral', options: [
    { value: 'green', label: '🟢 Vert' },
    { value: 'orange', label: '🟠 Orange' },
    { value: 'red', label: '🔴 Rouge' },
    { value: 'neutral', label: '⚪ Neutre' },
  ]},
  { key: 'screen', label: 'Écran', type: 'select', required: true, options: [
    { value: 'accueil', label: 'Accueil' },
    { value: 'finance', label: 'Finance' },
    { value: 'rh', label: 'RH' },
    { value: 'operationnel', label: 'Opérationnel' },
    { value: 'gouvernance', label: 'Gouvernance' },
    { value: 'risque', label: 'Risque' },
    { value: 'pta', label: 'PTA' },
    { value: 'p2p', label: 'P2P' },
  ]},
  { key: 'category', label: 'Catégorie', type: 'text', required: true },
  { key: 'period_year', label: 'Année', type: 'number', required: true, defaultValue: 2026 },
  { key: 'period_quarter', label: 'Trimestre', type: 'number' },
  { key: 'period_month', label: 'Mois', type: 'number' },
  { key: 'direction', label: 'Direction', type: 'text', hidden: true },
  { key: 'source', label: 'Source', type: 'text', hidden: true },
  { key: 'notes', label: 'Notes', type: 'textarea', hidden: true },
];

export function KpiValuesDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterScreen, setFilterScreen] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchData = async () => {
    setLoading(true);
    let query = supabase.from('kpi_values').select('*').order('screen').order('kpi_code');
    if (filterScreen !== 'all') query = query.eq('screen', filterScreen);
    if (filterStatus !== 'all') query = query.eq('status', filterStatus);
    const { data: rows } = await query;
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [filterScreen, filterStatus]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Select value={filterScreen} onValueChange={setFilterScreen}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Écran" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les écrans</SelectItem>
            <SelectItem value="accueil">Accueil</SelectItem>
            <SelectItem value="finance">Finance</SelectItem>
            <SelectItem value="rh">RH</SelectItem>
            <SelectItem value="operationnel">Opérationnel</SelectItem>
            <SelectItem value="gouvernance">Gouvernance</SelectItem>
            <SelectItem value="risque">Risque</SelectItem>
            <SelectItem value="pta">PTA</SelectItem>
            <SelectItem value="p2p">P2P</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32 h-8 text-xs"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="green">🟢 Vert</SelectItem>
            <SelectItem value="orange">🟠 Orange</SelectItem>
            <SelectItem value="red">🔴 Rouge</SelectItem>
            <SelectItem value="neutral">⚪ Neutre</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <GenericDataTable
        title="Valeurs KPI"
        tableName="kpi_values"
        columns={COLUMNS}
        data={data}
        loading={loading}
        onRefresh={fetchData}
        canDelete
      />
    </div>
  );
}
