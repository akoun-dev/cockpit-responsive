import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmployeeDetailDialog } from './EmployeeDetailDialog';

interface Employee {
  id: string;
  full_name: string;
  matricule: string;
  gender: string;
  direction: string;
  department: string | null;
  service: string | null;
  position: string | null;
  status: string | null;
  program_mtnd: string | null;
  hire_date: string | null;
  email: string | null;
  phone: string | null;
  photo_url: string | null;
}

export interface OrgNodePath {
  direction: string;
  department?: string;
  service?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nodeLabel: string;
  nodeLevel: string;
  path: OrgNodePath;
  employees: Employee[];
}

export function OrgEmployeeListDialog({ open, onOpenChange, nodeLabel, nodeLevel, path, employees }: Props) {
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if ((e.direction || 'Non défini') !== path.direction) return false;
      if (path.department && (e.department || 'Non défini') !== path.department) return false;
      if (path.service && (e.service || 'Non défini') !== path.service) return false;
      return true;
    });
  }, [employees, path]);

  const levelLabels: Record<string, string> = {
    direction: 'Direction',
    department: 'Département',
    service: 'Service',
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {nodeLabel}
              <Badge variant="secondary" className="text-xs">{levelLabels[nodeLevel] || nodeLevel}</Badge>
              <Badge variant="outline" className="text-xs">{filtered.length} employé{filtered.length > 1 ? 's' : ''}</Badge>
            </DialogTitle>
          </DialogHeader>
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Aucun employé trouvé.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Poste</TableHead>
                  <TableHead>Matricule</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((emp) => (
                  <TableRow
                    key={emp.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedEmployee(emp)}
                  >
                    <TableCell className="font-medium">{emp.full_name}</TableCell>
                    <TableCell className="text-muted-foreground">{emp.position || '—'}</TableCell>
                    <TableCell className="text-xs">{emp.matricule}</TableCell>
                    <TableCell>
                      <Badge variant={emp.status === 'actif' ? 'default' : 'secondary'}
                        className={emp.status === 'actif' ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200' : ''}>
                        {emp.status || 'inconnu'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
      <EmployeeDetailDialog
        employee={selectedEmployee}
        open={!!selectedEmployee}
        onOpenChange={(o) => { if (!o) setSelectedEmployee(null); }}
      />
    </>
  );
}
