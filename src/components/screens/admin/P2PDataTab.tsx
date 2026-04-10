import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

const COLUMNS: ColumnDef[] = [
  { key: 'reference', label: 'Référence', type: 'text', required: true },
  { key: 'supplier_name', label: 'Fournisseur', type: 'text', required: true },
  { key: 'amount', label: 'Montant (FCFA)', type: 'number', defaultValue: 0 },
  { key: 'current_step', label: 'Étape', type: 'select', options: [
    { value: 'eb_emission', label: 'Émission EB' },
    { value: 'eb_reception_djmg', label: 'Réception DJMG' },
    { value: 'eb_reception_sapm', label: 'Réception SAPM' },
    { value: 'eb_affectation', label: 'Affectation acheteur' },
    { value: 'bc_signature', label: 'Signature BC' },
    { value: 'livraison', label: 'Livraison' },
    { value: 'paiement', label: 'Paiement' },
  ]},
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'on_track', options: [
    { value: 'on_track', label: '🟢 En cours' },
    { value: 'at_risk', label: '🟠 À risque' },
    { value: 'blocked', label: '🔴 Bloqué' },
    { value: 'completed', label: '✅ Terminé' },
  ]},
  { key: 'responsible_direction', label: 'Direction', type: 'text' },
  { key: 'acheteur', label: 'Acheteur', type: 'text', hidden: true },
  { key: 'type_achat', label: 'Type achat', type: 'text', hidden: true },
  { key: 'start_date', label: 'Date début', type: 'date' },
  { key: 'expected_end_date', label: 'Date fin prévue', type: 'date' },
  { key: 'eb_number', label: 'N° EB', type: 'text', hidden: true },
  { key: 'bc_number', label: 'N° BC', type: 'text', hidden: true },
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
  { key: 'notes', label: 'Notes', type: 'textarea', hidden: true },
];

export function P2PDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchData = async () => {
    setLoading(true);
    let query = supabase.from('p2p_timeline').select('*').order('created_at', { ascending: false });
    if (filterStatus !== 'all') query = query.eq('status', filterStatus);
    const { data: rows } = await query;
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [filterStatus]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="on_track">🟢 En cours</SelectItem>
            <SelectItem value="at_risk">🟠 À risque</SelectItem>
            <SelectItem value="blocked">🔴 Bloqué</SelectItem>
            <SelectItem value="completed">✅ Terminé</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <GenericDataTable
        title="Dossiers P2P"
        tableName="p2p_timeline"
        columns={COLUMNS}
        data={data}
        loading={loading}
        onRefresh={fetchData}
        canDelete
      />
    </div>
  );
}
