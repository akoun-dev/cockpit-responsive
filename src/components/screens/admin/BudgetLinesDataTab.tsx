import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const COLUMNS: ColumnDef[] = [
  { key: 'direction', label: 'Direction', type: 'text', required: true },
  { key: 'programme', label: 'Programme', type: 'text', required: true },
  { key: 'description', label: 'Description', type: 'text', required: true, truncate: true },
  { key: 'budget_amount', label: 'Budget (FCFA)', type: 'number', required: true },
  { key: 'committed_amount', label: 'Engagé', type: 'number', defaultValue: 0 },
  { key: 'actual_amount', label: 'Réalisé', type: 'number', defaultValue: 0 },
  { key: 'execution_rate', label: 'Taux exec. (%)', type: 'number' },
  { key: 'category', label: 'Catégorie', type: 'select', defaultValue: 'INVESTISSEMENT', options: [
    { value: 'INVESTISSEMENT', label: 'Investissement' },
    { value: 'FONCTIONNEMENT', label: 'Fonctionnement' },
    { value: 'PERSONNEL', label: 'Personnel' },
    { value: 'DETTE', label: 'Dette' },
  ]},
  { key: 'year', label: 'Année', type: 'number', required: true, defaultValue: 2026 },
  { key: 'reference_erp', label: 'Réf. ERP', type: 'text', hidden: true },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'active', hidden: true, options: [
    { value: 'active', label: 'Active' },
    { value: 'closed', label: 'Clôturée' },
  ]},
];

export function BudgetLinesDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDir, setFilterDir] = useState('all');
  const [directions, setDirections] = useState<string[]>([]);

  const fetchData = async () => {
    setLoading(true);
    let query = supabase.from('budget_lines').select('*').order('direction').order('programme');
    if (filterDir !== 'all') query = query.eq('direction', filterDir);
    const { data: rows } = await query;
    const list = (rows ?? []) as Record<string, unknown>[];
    setData(list);
    if (directions.length === 0) {
      const unique = [...new Set(list.map(r => String(r.direction)))].sort();
      setDirections(unique);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [filterDir]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Select value={filterDir} onValueChange={setFilterDir}>
          <SelectTrigger className="w-48 h-8 text-xs"><SelectValue placeholder="Direction" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les directions</SelectItem>
            {directions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <GenericDataTable
        title="Lignes budgétaires"
        tableName="budget_lines"
        columns={COLUMNS}
        data={data}
        loading={loading}
        onRefresh={fetchData}
      />
    </div>
  );
}
