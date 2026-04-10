import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GenericDataTable, type ColumnDef } from './GenericDataTable';

const COLUMNS: ColumnDef[] = [
  { key: 'matricule', label: 'Matricule', type: 'text', required: true },
  { key: 'full_name', label: 'Nom complet', type: 'text', required: true },
  { key: 'gender', label: 'Genre', type: 'select', required: true, options: [
    { value: 'M', label: 'Masculin' }, { value: 'F', label: 'Féminin' },
  ]},
  { key: 'direction', label: 'Direction', type: 'text', required: true },
  { key: 'department', label: 'Département', type: 'text' },
  { key: 'service', label: 'Service', type: 'text', hidden: true },
  { key: 'position', label: 'Poste', type: 'text', hidden: true },
  { key: 'email', label: 'Email', type: 'text', hidden: true },
  { key: 'phone', label: 'Téléphone', type: 'text', hidden: true },
  { key: 'hire_date', label: 'Date d\'embauche', type: 'date', hidden: true },
  { key: 'status', label: 'Statut', type: 'select', defaultValue: 'actif', options: [
    { value: 'actif', label: 'Actif' }, { value: 'inactif', label: 'Inactif' },
    { value: 'detache', label: 'Détaché' }, { value: 'retraite', label: 'Retraité' },
  ]},
  { key: 'program_mtnd', label: 'Programme MTND', type: 'text', hidden: true },
];

export function EmployeesDataTab() {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    const { data: rows } = await supabase.from('employees').select('*').order('matricule');
    setData((rows ?? []) as Record<string, unknown>[]);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  return (
    <GenericDataTable
      title="Employés"
      tableName="employees"
      columns={COLUMNS}
      data={data}
      loading={loading}
      onRefresh={fetch}
      canDelete
    />
  );
}
