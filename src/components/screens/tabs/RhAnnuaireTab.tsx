import { useState, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Users, Download, Upload, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmployeeDetailDialog } from '../rh/EmployeeDetailDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const PAGE_SIZE = 24;

function getInitials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

// Column name mapping (flexible matching)
const COL_MAP: Record<string, string> = {
  'nom & prénoms': 'full_name',
  'nom & prenoms': 'full_name',
  'nom et prénoms': 'full_name',
  'nom et prenoms': 'full_name',
  'nom complet': 'full_name',
  'matricule': 'matricule',
  'genre': 'gender',
  'fonction': 'position',
  'adresse e-mail': 'email',
  'email': 'email',
  'département': 'department',
  'departement': 'department',
  'direction': 'direction',
  'service': 'service',
  'ministère': 'program_mtnd',
  'ministere': 'program_mtnd',
};

function mapColumns(headers: string[]): Record<number, string> {
  const mapping: Record<number, string> = {};
  headers.forEach((h, i) => {
    const key = h?.toString().trim().toLowerCase();
    if (key && COL_MAP[key]) {
      mapping[i] = COL_MAP[key];
    }
  });
  return mapping;
}

export function RhAnnuaireTab() {
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('actif');
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [page, setPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const syncInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees-annuaire'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('full_name');
      if (error) throw error;
      return data;
    },
  });

  const importMutation = useMutation({
    mutationFn: async (rows: Record<string, unknown>[]) => {
      let created = 0, errors = 0;
      for (let i = 0; i < rows.length; i += 50) {
        const batch = rows.slice(i, i + 50);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await supabase
          .from('employees')
          .upsert(batch as any[], { onConflict: 'matricule' });
        if (error) {
          errors += batch.length;
          console.error('Batch error:', error);
        } else {
          created += batch.length;
        }
      }
      return { total: rows.length, processed: created, errors };
    },
    onSuccess: (result) => {
      toast.success(`Import terminé: ${result.processed} employé(s) traité(s)${result.errors > 0 ? `, ${result.errors} erreur(s)` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['employees-annuaire'] });
      queryClient.invalidateQueries({ queryKey: ['employees-orgchart'] });
      queryClient.invalidateQueries({ queryKey: ['employees-inactive-count'] });
    },
    onError: (e) => {
      toast.error(`Erreur import: ${e.message}`);
    },
  });

  const syncMutation = useMutation({
    mutationFn: async (employees: Record<string, string>[]) => {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/sync-personnel-xlsx`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
          body: JSON.stringify({ employees }),
        }
      );
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (result) => {
      toast.success(`Synchronisation terminée: ${result.inserted} employé(s) insérés, ${result.photos_preserved} photo(s) conservées`);
      queryClient.invalidateQueries({ queryKey: ['employees-annuaire'] });
      queryClient.invalidateQueries({ queryKey: ['employees-orgchart'] });
      queryClient.invalidateQueries({ queryKey: ['employees-inactive-count'] });
    },
    onError: (e) => {
      toast.error(`Erreur sync: ${e.message}`);
    },
  });

  const handleSyncUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        
        let headerIdx = -1;
        for (let i = 0; i < Math.min(10, raw.length); i++) {
          const row = raw[i] as string[];
          if (row.some(c => c?.toString().toLowerCase().includes('matricule'))) {
            headerIdx = i;
            break;
          }
        }
        if (headerIdx === -1) {
          toast.error('Colonne "Matricule" introuvable');
          return;
        }

        const colMap = mapColumns((raw[headerIdx] as string[]).map(String));
        if (!Object.values(colMap).includes('matricule') || !Object.values(colMap).includes('full_name')) {
          toast.error('Colonnes requises manquantes: Matricule et Nom');
          return;
        }

        const emps: Record<string, string>[] = [];
        for (let r = headerIdx + 1; r < raw.length; r++) {
          const row = raw[r] as string[];
          const emp: Record<string, string> = {};
          Object.entries(colMap).forEach(([colIdx, field]) => {
            const val = row[Number(colIdx)]?.toString().trim();
            if (val) emp[field] = val;
          });
          if (!emp.matricule || !emp.full_name) continue;
          emp.matricule = emp.matricule.replace(/\D/g, '').padStart(5, '0');
          if (!emp.gender) emp.gender = 'M';
          if (!emp.direction) emp.direction = 'Non spécifiée';
          emps.push(emp);
        }

        if (emps.length === 0) {
          toast.error('Aucun employé valide trouvé');
          return;
        }

        toast.info(`${emps.length} employé(s) détecté(s), synchronisation complète…`);
        syncMutation.mutate(emps);
      } catch (err: unknown) {
        toast.error(`Erreur: ${(err as Error).message}`);
      }
    };
    reader.readAsArrayBuffer(file);
    if (syncInputRef.current) syncInputRef.current.value = '';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        
        let headerIdx = -1;
        for (let i = 0; i < Math.min(10, raw.length); i++) {
          if (raw[i].some(c => c?.toString().toLowerCase().includes('matricule'))) {
            headerIdx = i;
            break;
          }
        }
        if (headerIdx === -1) {
          toast.error('Colonne "Matricule" introuvable dans le fichier');
          return;
        }

        const colMap = mapColumns(raw[headerIdx].map(String));
        if (!colMap || !Object.values(colMap).includes('matricule') || !Object.values(colMap).includes('full_name')) {
          toast.error('Colonnes requises manquantes: Matricule et Nom');
          return;
        }

        const emps: Record<string, any>[] = [];
        for (let r = headerIdx + 1; r < raw.length; r++) {
          const row = raw[r];
          const emp: Record<string, any> = { status: 'actif' };
          
          Object.entries(colMap).forEach(([colIdx, field]) => {
            const val = row[Number(colIdx)]?.toString().trim();
            if (val) emp[field] = val;
          });

          if (!emp.matricule || !emp.full_name) continue;
          emp.matricule = emp.matricule.replace(/\D/g, '').padStart(5, '0');
          if (!emp.gender) emp.gender = 'M';
          if (!emp.direction) emp.direction = 'Non spécifiée';

          emps.push(emp);
        }

        if (emps.length === 0) {
          toast.error('Aucun employé valide trouvé dans le fichier');
          return;
        }

        toast.info(`${emps.length} employé(s) détecté(s), import en cours…`);
        importMutation.mutate(emps);
      } catch (err: any) {
        toast.error(`Erreur de lecture: ${err.message}`);
      }
    };
    reader.readAsArrayBuffer(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const directions = useMemo(() => {
    const set = new Set(employees.map(e => e.direction));
    return Array.from(set).sort();
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return employees.filter(e => {
      if (directionFilter !== 'all' && e.direction !== directionFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (q && ![e.full_name, e.matricule, e.email, e.position].some(f => f?.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [employees, search, directionFilter, statusFilter]);

  // Reset page when filters change
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Reset page on filter change
  const handleSearchChange = (v: string) => { setSearch(v); setPage(1); };
  const handleDirectionChange = (v: string) => { setDirectionFilter(v); setPage(1); };
  const handleStatusChange = (v: string) => { setStatusFilter(v); setPage(1); };

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, matricule, email, poste…"
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={directionFilter} onValueChange={handleDirectionChange}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les directions</SelectItem>
            {directions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="actif">Actif</SelectItem>
            <SelectItem value="inactif">Inactif</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Counter + Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>{filtered.length} employé{filtered.length > 1 ? 's' : ''} trouvé{filtered.length > 1 ? 's' : ''}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={syncInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleSyncUpload}
          />
          <Button
            variant="default"
            size="sm"
            onClick={() => syncInputRef.current?.click()}
            disabled={syncMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            {syncMutation.isPending ? 'Sync…' : 'Synchroniser fichier officiel'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileUpload}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importMutation.isPending}
          >
            <Upload className="h-4 w-4 mr-1" />
            {importMutation.isPending ? 'Import…' : 'Importer Excel'}
          </Button>
          {filtered.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => {
              const cols = ['Matricule','Nom complet','Poste','Direction','Département','Service','Email','Téléphone','Statut','Date d\'embauche'];
              const esc = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
              const rows = filtered.map(e => [e.matricule, e.full_name, e.position, e.direction, e.department, e.service, e.email, e.phone, e.status, e.hire_date].map(v => esc(v ?? '')).join(','));
              const csv = '\uFEFF' + cols.join(',') + '\n' + rows.join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `ANSUT_Annuaire_RH_${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}>
              <Download className="h-4 w-4 mr-1" /> Exporter CSV
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">Aucun employé trouvé.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginated.map(emp => {
              const isActive = emp.status === 'actif';
              return (
                <Card
                  key={emp.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedEmployee(emp)}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    <Avatar className="h-11 w-11">
                      {emp.photo_url && <AvatarImage src={emp.photo_url} alt={emp.full_name} />}
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {getInitials(emp.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{emp.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{emp.position || '—'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground truncate">{emp.direction}</span>
                        <Badge variant={isActive ? 'default' : 'secondary'} className={`text-xs px-1.5 py-0 ${isActive ? 'bg-emerald-500/15 text-emerald-700 border-emerald-200' : ''}`}>
                          {emp.status || '?'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Précédent
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                Suivant <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </>
      )}

      <EmployeeDetailDialog
        employee={selectedEmployee}
        open={!!selectedEmployee}
        onOpenChange={open => { if (!open) setSelectedEmployee(null); }}
      />
    </div>
  );
}
