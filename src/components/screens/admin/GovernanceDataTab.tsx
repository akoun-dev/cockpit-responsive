import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const CALENDAR_COLUMNS: ColumnDef[] = [
  { key: 'title', label: 'Titre', type: 'text', required: true, truncate: true },
  { key: 'event_type', label: 'Type', type: 'select', required: true, options: [
    { value: 'ca', label: 'Conseil d\'Administration' },
    { value: 'ag', label: 'Assemblée Générale' },
    { value: 'comite', label: 'Comité' },
    { value: 'reunion', label: 'Réunion' },
    { value: 'audit', label: 'Audit' },
    { value: 'reporting', label: 'Reporting' },
  ]},
  { key: 'due_date', label: 'Date échéance', type: 'date', required: true },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'pending', options: [
    { value: 'pending', label: 'En attente' }, { value: 'completed', label: 'Terminé' },
    { value: 'overdue', label: 'En retard' }, { value: 'cancelled', label: 'Annulé' },
  ]},
  { key: 'responsible_name', label: 'Responsable', type: 'text' },
  { key: 'responsible_direction', label: 'Direction', type: 'text', hidden: true },
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
  { key: 'documents_required', label: 'Documents requis', type: 'textarea', hidden: true },
  { key: 'notes', label: 'Notes', type: 'textarea', hidden: true },
];

const RATIO_COLUMNS: ColumnDef[] = [
  { key: 'code', label: 'Code', type: 'text', required: true },
  { key: 'name', label: 'Nom', type: 'text', required: true, truncate: true },
  { key: 'category', label: 'Catégorie', type: 'text', required: true },
  { key: 'current_value', label: 'Valeur actuelle', type: 'number' },
  { key: 'target_value', label: 'Cible', type: 'number' },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'compliant', options: [
    { value: 'compliant', label: 'Conforme' }, { value: 'warning', label: 'Alerte' },
    { value: 'non_compliant', label: 'Non conforme' },
  ]},
  { key: 'formula', label: 'Formule', type: 'text', hidden: true },
  { key: 'description', label: 'Description', type: 'textarea', hidden: true },
];

export function GovernanceDataTab() {
  const [calendar, setCalendar] = useState<Record<string, unknown>[]>([]);
  const [ratios, setRatios] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    const [c, r] = await Promise.all([
      supabase.from('governance_calendar').select('*').order('due_date'),
      supabase.from('governance_ratios').select('*').order('code'),
    ]);
    setCalendar((c.data ?? []) as Record<string, unknown>[]);
    setRatios((r.data ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  return (
    <div className="space-y-6">
      <GenericDataTable
        title="Calendrier de gouvernance"
        tableName="governance_calendar"
        columns={CALENDAR_COLUMNS}
        data={calendar}
        loading={loading}
        onRefresh={fetchAll}
      />
      <GenericDataTable
        title="Ratios de gouvernance"
        tableName="governance_ratios"
        columns={RATIO_COLUMNS}
        data={ratios}
        loading={loading}
        onRefresh={fetchAll}
      />
    </div>
  );
}
