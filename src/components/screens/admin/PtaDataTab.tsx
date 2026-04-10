import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const OBJ_COLUMNS: ColumnDef[] = [
  { key: 'reference', label: 'Réf.', type: 'text', required: true },
  { key: 'name', label: 'Objectif', type: 'text', required: true, truncate: true },
  { key: 'pillar', label: 'Pilier', type: 'select', required: true, options: [
    { value: 'AU', label: 'AU' }, { value: 'UU', label: 'UU' },
    { value: 'CNU', label: 'CNU' }, { value: 'GI', label: 'GI' },
  ]},
  { key: 'responsible_direction', label: 'Direction', type: 'text' },
  { key: 'progress', label: 'Avancement (%)', type: 'number', defaultValue: 0 },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'en_cours', options: [
    { value: 'en_cours', label: 'En cours' }, { value: 'termine', label: 'Terminé' },
    { value: 'en_retard', label: 'En retard' }, { value: 'non_demarre', label: 'Non démarré' },
  ]},
  { key: 'budget_allocated', label: 'Budget alloué', type: 'number', hidden: true },
  { key: 'budget_consumed', label: 'Budget consommé', type: 'number', hidden: true },
  { key: 'weight', label: 'Poids', type: 'number', hidden: true },
];

const ACT_COLUMNS: ColumnDef[] = [
  { key: 'reference', label: 'Réf.', type: 'text', required: true },
  { key: 'name', label: 'Activité', type: 'text', required: true, truncate: true },
  { key: 'quarter', label: 'Trimestre', type: 'number', required: true },
  { key: 'responsible_name', label: 'Responsable', type: 'text' },
  { key: 'progress', label: 'Avancement (%)', type: 'number', defaultValue: 0 },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'non_demarre', options: [
    { value: 'en_cours', label: 'En cours' }, { value: 'termine', label: 'Terminé' },
    { value: 'en_retard', label: 'En retard' }, { value: 'non_demarre', label: 'Non démarré' },
  ]},
  { key: 'budget_allocated', label: 'Budget alloué', type: 'number', hidden: true },
  { key: 'budget_consumed', label: 'Budget consommé', type: 'number', hidden: true },
  { key: 'planned_start_date', label: 'Début prévu', type: 'date', hidden: true },
  { key: 'planned_end_date', label: 'Fin prévue', type: 'date', hidden: true },
  { key: 'deliverables', label: 'Livrables', type: 'textarea', hidden: true },
  { key: 'notes', label: 'Notes', type: 'textarea', hidden: true },
];

export function PtaDataTab() {
  const [objectives, setObjectives] = useState<Record<string, unknown>[]>([]);
  const [activities, setActivities] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    const [o, a] = await Promise.all([
      supabase.from('pta_objectives').select('*').order('reference'),
      supabase.from('pta_activities').select('*').order('reference'),
    ]);
    setObjectives((o.data ?? []) as Record<string, unknown>[]);
    setActivities((a.data ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  return (
    <Tabs defaultValue="objectives" className="space-y-4">
      <TabsList className="h-8">
        <TabsTrigger value="objectives" className="text-xs">Objectifs ({objectives.length})</TabsTrigger>
        <TabsTrigger value="activities" className="text-xs">Activités ({activities.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="objectives">
        <GenericDataTable
          title="Objectifs PTA"
          tableName="pta_objectives"
          columns={OBJ_COLUMNS}
          data={objectives}
          loading={loading}
          onRefresh={fetchAll}
          canDelete
        />
      </TabsContent>
      <TabsContent value="activities">
        <GenericDataTable
          title="Activités PTA"
          tableName="pta_activities"
          columns={ACT_COLUMNS}
          data={activities}
          loading={loading}
          onRefresh={fetchAll}
          canDelete
        />
      </TabsContent>
    </Tabs>
  );
}
