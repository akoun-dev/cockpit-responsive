import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { DIRECTIONS } from '@/lib/constants';
import { Plus, Search, ChevronLeft, ChevronRight, FolderKanban } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { ProjectStatsBar } from './projets/ProjectStatsBar';
import { ProjectDetailDialog } from './projets/ProjectDetailDialog';
import { ProjectFormDialog } from './projets/ProjectFormDialog';
import { ProjectTreemap } from './projets/ProjectTreemap';

interface Programme { id: string; code: string; name: string; }

interface Project {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  direction: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
  budget_consumed: number | null;
  progress: number | null;
  manager: string | null;
  risk_level: string | null;
  priority: string | null;
  programme_id: string | null;
  programme?: { code: string; name: string } | null;
}

interface Milestone {
  id: string;
  code: string | null;
  project_id: string;
  label: string;
  due_date: string | null;
  status: string;
}

const STATUS_COLORS: Record<string, string> = {
  en_cours: 'bg-blue-500/10 text-blue-700',
  termine: 'bg-green-500/10 text-green-700',
  planifie: 'bg-muted text-muted-foreground',
  suspendu: 'bg-amber-500/10 text-amber-700',
};
const STATUS_LABELS: Record<string, string> = {
  en_cours: 'En cours', termine: 'Terminé', planifie: 'Planifié', suspendu: 'Suspendu',
};
const RISK_COLORS: Record<string, string> = {
  low: 'bg-green-500/10 text-green-700',
  medium: 'bg-amber-500/10 text-amber-700',
  high: 'bg-orange-500/10 text-orange-700',
  critical: 'bg-destructive/10 text-destructive',
};
const RISK_LABELS: Record<string, string> = {
  low: 'Faible', medium: 'Moyen', high: 'Élevé', critical: 'Critique',
};

function fmt(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Mrd`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(0)} M`;
  return n.toLocaleString('fr-FR');
}

const PAGE_SIZE = 10;

export function ProjetsScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterDir, setFilterDir] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');
  const [filterProg, setFilterProg] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  // Dialogs
  const [detailProject, setDetailProject] = useState<Project | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState<any>(null);

  const load = async () => {
    const [pRes, mRes, prRes] = await Promise.all([
      supabase.from('projects').select('*, programmes(code, name)').order('code'),
      supabase.from('project_milestones').select('*').order('due_date'),
      supabase.from('programmes').select('id, code, name').order('display_order'),
    ]);
    if (pRes.data) {
      setProjects(pRes.data.map((p: any) => ({ ...p, programme: p.programmes })));
    }
    if (mRes.data) setMilestones(mRes.data);
    if (prRes.data) setProgrammes(prRes.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return projects.filter((p) => {
      if (filterDir !== 'all' && p.direction !== filterDir) return false;
      if (filterStatus !== 'all' && p.status !== filterStatus) return false;
      if (filterRisk !== 'all' && p.risk_level !== filterRisk) return false;
      if (filterProg !== 'all' && p.programme_id !== filterProg) return false;
      if (q && !(p.name.toLowerCase().includes(q) || (p.code ?? '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [projects, filterDir, filterStatus, filterRisk, filterProg, search]);

  const stats = useMemo(() => ({
    total: filtered.length,
    budgetTotal: filtered.reduce((s, p) => s + (p.budget ?? 0), 0),
    avgProgress: filtered.length > 0 ? Math.round(filtered.reduce((s, p) => s + (p.progress ?? 0), 0) / filtered.length) : 0,
    enRetard: filtered.filter((p) => {
      if (p.status === 'termine') return false;
      if (!p.end_date) return false;
      return new Date(p.end_date) < new Date() && (p.progress ?? 0) < 100;
    }).length,
    critiques: filtered.filter((p) => p.risk_level === 'critical' || p.risk_level === 'high').length,
  }), [filtered]);

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  useEffect(() => { setPage(0); }, [filterDir, filterStatus, filterRisk, filterProg, search]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ModuleCockpitHeader
        moduleId="projets"
        moduleLabel="Projets GIP"
        moduleIcon={<FolderKanban className="h-5 w-5 text-primary" />}
        moduleSummary={`Portefeuille de ${projects.length} projets du GIP ANSUT`}
        gradient="var(--gradient-projets)"
      >
        <Button size="sm" onClick={() => { setEditData(null); setFormOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Nouveau projet
        </Button>
      </ModuleCockpitHeader>

      <ProjectStatsBar stats={stats} />

      <Tabs defaultValue="liste">
        <TabsList>
          <TabsTrigger value="liste">Tableau</TabsTrigger>
          <TabsTrigger value="jalons">Jalons</TabsTrigger>
          <TabsTrigger value="treemap">Treemap</TabsTrigger>
        </TabsList>

        <TabsContent value="liste" className="space-y-3">
          {/* Filters */}
          <div className="flex gap-2 flex-wrap items-center">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8 h-9 w-48 text-xs" placeholder="Rechercher…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={filterProg} onValueChange={setFilterProg}>
              <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="Programme" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous programmes</SelectItem>
                {programmes.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
              </SelectContent>
            </Select>
            <Select value={filterDir} onValueChange={setFilterDir}>
              <SelectTrigger className="w-28 h-9 text-xs"><SelectValue placeholder="Direction" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes</SelectItem>
                {DIRECTIONS.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-28 h-9 text-xs"><SelectValue placeholder="Statut" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="en_cours">En cours</SelectItem>
                <SelectItem value="planifie">Planifié</SelectItem>
                <SelectItem value="termine">Terminé</SelectItem>
                <SelectItem value="suspendu">Suspendu</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterRisk} onValueChange={setFilterRisk}>
              <SelectTrigger className="w-28 h-9 text-xs"><SelectValue placeholder="Risque" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous</SelectItem>
                <SelectItem value="low">Faible</SelectItem>
                <SelectItem value="medium">Moyen</SelectItem>
                <SelectItem value="high">Élevé</SelectItem>
                <SelectItem value="critical">Critique</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              {paginated.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">Aucun projet trouvé.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Code</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead className="w-32">Programme</TableHead>
                      <TableHead className="w-16">Dir.</TableHead>
                      <TableHead className="w-24">Budget</TableHead>
                      <TableHead className="w-28">Avancement</TableHead>
                      <TableHead className="w-20">Risque</TableHead>
                      <TableHead className="w-20">Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((p) => (
                      <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetailProject(p)}>
                        <TableCell className="text-xs font-mono text-muted-foreground">{p.code ?? '—'}</TableCell>
                        <TableCell>
                          <p className="font-medium text-sm truncate max-w-[260px]">{p.name}</p>
                        </TableCell>
                        <TableCell className="text-xs">{p.programme?.name ?? '—'}</TableCell>
                        <TableCell className="text-xs">{p.direction ?? '—'}</TableCell>
                        <TableCell className="text-xs font-medium">{fmt(p.budget ?? 0)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={p.progress ?? 0} className="h-2 flex-1" />
                            <span className="text-xs text-muted-foreground w-8">{p.progress ?? 0}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs ${RISK_COLORS[p.risk_level ?? 'low']}`}>
                            {RISK_LABELS[p.risk_level ?? 'low']}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs ${STATUS_COLORS[p.status]}`}>
                            {STATUS_LABELS[p.status] ?? p.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{filtered.length} projets • Page {page + 1}/{totalPages}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="icon" className="h-7 w-7" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-7 w-7" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="jalons" className="space-y-3">
          <JalonsTab projects={projects} milestones={milestones} />
        </TabsContent>

        <TabsContent value="treemap">
          <ProjectTreemap projects={projects} />
        </TabsContent>
      </Tabs>

      <ProjectDetailDialog
        project={detailProject}
        milestones={milestones.filter((m) => m.project_id === detailProject?.id)}
        open={!!detailProject}
        onOpenChange={(v) => { if (!v) setDetailProject(null); }}
      />

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        programmes={programmes}
        editData={editData}
        onSaved={load}
      />
    </div>
  );
}

/* ─── Jalons sub-tab ─── */
function JalonsTab({ projects, milestones }: { projects: Project[]; milestones: Milestone[] }) {
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const projectMilestones = milestones.filter((m) => m.project_id === selectedProject);

  const MILESTONE_COLORS: Record<string, string> = {
    termine: 'bg-green-500/10 text-green-700',
    en_cours: 'bg-blue-500/10 text-blue-700',
    a_faire: 'bg-muted text-muted-foreground',
  };

  return (
    <>
      <Select value={selectedProject ?? ''} onValueChange={setSelectedProject}>
        <SelectTrigger className="w-72 h-9 text-xs"><SelectValue placeholder="Sélectionner un projet" /></SelectTrigger>
        <SelectContent>
          {projects.map((p) => (<SelectItem key={p.id} value={p.id}>{p.code} — {p.name}</SelectItem>))}
        </SelectContent>
      </Select>

      <Card>
        <CardContent className="p-4">
          {!selectedProject ? (
            <p className="text-sm text-muted-foreground">Sélectionnez un projet ci-dessus.</p>
          ) : projectMilestones.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun jalon pour ce projet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jalon</TableHead>
                  <TableHead className="w-28">Échéance</TableHead>
                  <TableHead className="w-24">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projectMilestones.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="text-sm">{m.label}</TableCell>
                    <TableCell className="text-xs">{m.due_date ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={`text-xs ${MILESTONE_COLORS[m.status] ?? ''}`}>
                        {m.status === 'termine' ? 'Terminé' : m.status === 'en_cours' ? 'En cours' : 'À faire'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
