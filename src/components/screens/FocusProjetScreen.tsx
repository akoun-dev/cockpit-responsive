import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  ArrowLeft, Crosshair, FolderKanban, TrendingUp, Users, MapPin,
  AlertTriangle, Calendar, Wallet, BrainCircuit, Loader2, Target,
  Globe, Signal, GraduationCap, ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* ── Types ─────────────────────────────────────── */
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
  axe_acces_universel: boolean | null;
  axe_usage_universel: boolean | null;
  axe_competence_numerique: boolean | null;
  axe_gouvernance_interne: boolean | null;
}

interface Milestone {
  id: string;
  label: string;
  status: string;
  due_date: string | null;
}

interface Site {
  id: string;
  name: string;
  region: string;
  status: string | null;
  type: string;
}

interface AiAnalysis {
  recommandation: string;
  insights: string[];
  actions: { type: string; description: string; impact: string; priority: string }[];
  score: number;
  status: string;
}

/* ── Helpers ───────────────────────────────────── */
const fmt = (n: number | null) => n != null ? new Intl.NumberFormat('fr-FR').format(n) : '—';
const fmtM = (n: number | null) => n != null ? `${(n / 1_000_000).toFixed(0)} M` : '—';

const STATUS_COLORS: Record<string, string> = {
  en_cours: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  termine: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  en_retard: 'bg-red-500/10 text-red-400 border-red-500/20',
  suspendu: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  planifie: 'bg-muted text-muted-foreground border-border',
};

const AXES = [
  { key: 'axe_acces_universel', label: 'Accès Universel', icon: Globe, desc: 'Connectivité et couverture réseau pour les populations non desservies' },
  { key: 'axe_usage_universel', label: 'Usage Universel', icon: Signal, desc: 'Services numériques accessibles à tous les citoyens' },
  { key: 'axe_competence_numerique', label: 'Compétence Numérique', icon: GraduationCap, desc: 'Formation et alphabétisation numérique des populations' },
  { key: 'axe_gouvernance_interne', label: 'Gouvernance Interne', icon: ShieldCheck, desc: 'Efficacité opérationnelle et pilotage institutionnel' },
] as const;

/* ── Main Component ────────────────────────────── */
export function FocusProjetScreen() {
  const { setActiveScreen } = useAppStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load projects list
  useEffect(() => {
    supabase.from('projects').select('*').order('name').then(({ data }) => {
      if (data) setProjects(data as Project[]);
      setLoading(false);
    });
  }, []);

  const project = useMemo(() => projects.find(p => p.id === selectedId), [projects, selectedId]);

  // Load milestones & sites when project changes
  useEffect(() => {
    if (!selectedId) { setMilestones([]); setSites([]); setAiAnalysis(null); return; }

    supabase.from('project_milestones').select('*').eq('project_id', selectedId).order('due_date').then(({ data }) => {
      if (data) setMilestones(data);
    });

    supabase.from('geo_sites').select('*').eq('project_id', selectedId).then(({ data }) => {
      if (data) setSites(data as Site[]);
    });
  }, [selectedId]);

  // Trigger AI analysis
  const runAiAnalysis = async () => {
    if (!project) return;
    setAiLoading(true);
    setAiAnalysis(null);

    const axes = AXES.filter(a => project[a.key as keyof Project]).map(a => a.label);
    const milestoneSummary = milestones.map(m => `${m.label}: ${m.status}${m.due_date ? ` (échéance: ${m.due_date})` : ''}`).join('\n');
    const siteSummary = sites.length > 0
      ? `Sites liés: ${sites.length} (${[...new Set(sites.map(s => s.region))].join(', ')})`
      : 'Aucun site infrastructure lié';

    const payload = {
      module: 'focus_projet',
      data: {
        projet: {
          nom: project.name,
          code: project.code,
          description: project.description,
          direction: project.direction,
          statut: project.status,
          avancement: project.progress,
          budget_total: project.budget,
          budget_consomme: project.budget_consumed,
          taux_execution: project.budget && project.budget_consumed ? Math.round((project.budget_consumed / project.budget) * 100) : 0,
          niveau_risque: project.risk_level,
          priorite: project.priority,
          date_debut: project.start_date,
          date_fin: project.end_date,
          axes_strategiques: axes,
          manager: project.manager,
        },
        jalons: milestoneSummary || 'Aucun jalon défini',
        infrastructure: siteSummary,
        nb_sites: sites.length,
        regions_impactees: [...new Set(sites.map(s => s.region))],
      },
    };

    try {
      const { data, error } = await supabase.functions.invoke('module-analysis', { body: payload });
      if (error) throw error;
      if (data?.result?.data) setAiAnalysis(data.result.data);
    } catch (e) {
      console.error('Focus projet AI error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  // Auto-trigger AI when project is selected
  useEffect(() => {
    if (selectedId && project) {
      const timer = setTimeout(runAiAnalysis, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedId]);

  const activeAxes = project ? AXES.filter(a => project[a.key as keyof Project]) : [];
  const budgetExec = project?.budget && project?.budget_consumed
    ? Math.round((project.budget_consumed / project.budget) * 100) : 0;

  const milestonesDone = milestones.filter(m => m.status === 'done').length;
  const milestonesTotal = milestones.length;

  return (
    <div className="min-h-screen bg-[#0B132B] text-white -m-6 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => setActiveScreen('accueil')} className="text-white/60 hover:text-white hover:bg-white/10">
          <ArrowLeft className="h-4 w-4 mr-1" /> Cockpit
        </Button>
        <div className="flex items-center gap-2">
          <Crosshair className="h-5 w-5 text-[hsl(var(--suta-purple))]" />
          <h1 className="text-xl font-extrabold tracking-tight">Focus Projet</h1>
        </div>
        <div className="ml-auto w-80">
          <Select value={selectedId ?? ''} onValueChange={setSelectedId}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Sélectionner un projet…" />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.code ? `${p.code} — ` : ''}{p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!selectedId && (
        <div className="flex flex-col items-center justify-center py-32 text-center space-y-4">
          <Crosshair className="h-16 w-16 text-white/10" />
          <p className="text-white/40 text-lg">Sélectionnez un projet pour voir son analyse d'impact complète</p>
          <p className="text-white/20 text-sm max-w-md">Impact opérationnel, budgétaire, sur les populations et alignement avec la mission de service universel</p>
        </div>
      )}

      {project && (
        <>
          {/* ── Zone 1: KPI Cards ──────────────────── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard icon={TrendingUp} label="Avancement" value={`${project.progress ?? 0}%`} sub={`Jalons: ${milestonesDone}/${milestonesTotal}`} color="text-blue-400" />
            <KpiCard icon={Wallet} label="Budget exécuté" value={`${budgetExec}%`} sub={`${fmtM(project.budget_consumed)} / ${fmtM(project.budget)}`} color="text-emerald-400" />
            <KpiCard icon={MapPin} label="Sites impactés" value={`${sites.length}`} sub={`${[...new Set(sites.map(s => s.region))].length} régions`} color="text-amber-400" />
            <KpiCard icon={AlertTriangle} label="Risque" value={project.risk_level ?? '—'} sub={project.priority ? `Priorité: ${project.priority}` : ''} color="text-red-400" />
          </div>

          {/* ── Zone 2: Project Details + Axes ─────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Project info */}
            <Card className="bg-white/5 border-white/10 lg:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white flex items-center gap-2">
                    <FolderKanban className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
                    {project.name}
                  </CardTitle>
                  <Badge className={cn('text-xs', STATUS_COLORS[project.status] ?? STATUS_COLORS.planifie)}>
                    {project.status.replace('_', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {project.description && <p className="text-white/60 text-sm leading-relaxed">{project.description}</p>}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <InfoItem label="Direction" value={project.direction} />
                  <InfoItem label="Manager" value={project.manager} />
                  <InfoItem label="Début" value={project.start_date} />
                  <InfoItem label="Fin" value={project.end_date} />
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-white/40">
                    <span>Avancement global</span>
                    <span>{project.progress ?? 0}%</span>
                  </div>
                  <Progress value={project.progress ?? 0} className="h-2 bg-white/10" />
                </div>

                {/* Timeline milestones */}
                {milestones.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-medium text-white/50 uppercase tracking-wider">Jalons clés</h4>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {milestones.map(m => (
                        <div key={m.id} className="flex items-center gap-2 text-sm">
                          <div className={cn('h-2 w-2 rounded-full shrink-0', m.status === 'done' ? 'bg-emerald-400' : m.status === 'in_progress' ? 'bg-blue-400' : 'bg-white/20')} />
                          <span className="text-white/70 truncate flex-1">{m.label}</span>
                          {m.due_date && <span className="text-white/30 text-xs">{m.due_date}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Axes stratégiques - Impact service universel */}
            <Card className="bg-white/5 border-white/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Target className="h-4 w-4 text-amber-400" />
                  Impact Service Universel
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {AXES.map(axe => {
                  const active = project[axe.key as keyof Project];
                  return (
                    <div key={axe.key} className={cn('rounded-lg p-3 border transition-all', active ? 'bg-[hsl(var(--suta-purple))]/10 border-[hsl(var(--suta-purple))]/30' : 'bg-white/3 border-white/5 opacity-40')}>
                      <div className="flex items-center gap-2 mb-1">
                        <axe.icon className={cn('h-4 w-4', active ? 'text-[hsl(var(--suta-purple))]' : 'text-white/30')} />
                        <span className={cn('text-sm font-medium', active ? 'text-white' : 'text-white/40')}>{axe.label}</span>
                        {active && <Badge variant="outline" className="ml-auto text-xs border-emerald-500/30 text-emerald-400 px-1.5 py-0">Actif</Badge>}
                      </div>
                      <p className="text-xs text-white/40 leading-relaxed">{axe.desc}</p>
                    </div>
                  );
                })}

                {activeAxes.length === 0 && (
                  <p className="text-white/30 text-xs text-center py-4">Aucun axe Service Universel rattaché</p>
                )}

                {/* Sites by region */}
                {sites.length > 0 && (
                  <div className="pt-3 border-t border-white/10">
                    <h4 className="text-xs font-medium text-white/50 uppercase tracking-wider mb-2">Régions impactées</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {[...new Set(sites.map(s => s.region))].map(r => (
                        <Badge key={r} variant="outline" className="text-xs border-white/20 text-white/60">{r}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── Zone 3: AI Analysis ────────────────── */}
          <Card className="bg-gradient-to-br from-[hsl(var(--suta-purple))]/10 to-blue-900/10 border-[hsl(var(--suta-purple))]/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5 text-[hsl(var(--suta-purple))]" />
                  Analyse d'Impact IA — Service Universel
                </CardTitle>
                <Button size="sm" variant="outline" onClick={runAiAnalysis} disabled={aiLoading} className="border-white/20 text-white/70 hover:bg-white/10">
                  {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <BrainCircuit className="h-3.5 w-3.5 mr-1.5" />}
                  {aiLoading ? 'Analyse…' : 'Relancer'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {aiLoading && !aiAnalysis && (
                <div className="flex items-center justify-center py-12 gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-[hsl(var(--suta-purple))]" />
                  <span className="text-white/50">Analyse en cours — impact opérationnel et populations…</span>
                </div>
              )}

              {aiAnalysis && (
                <div className="space-y-5">
                  {/* Score + Status */}
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      'h-14 w-14 rounded-xl flex items-center justify-center text-xl font-bold',
                      aiAnalysis.status === 'good' ? 'bg-emerald-500/20 text-emerald-400' :
                      aiAnalysis.status === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-red-500/20 text-red-400'
                    )}>
                      {aiAnalysis.score}/10
                    </div>
                    <div>
                      <p className="text-white font-medium">Score d'impact global</p>
                      <p className="text-white/40 text-sm">{aiAnalysis.recommandation}</p>
                    </div>
                  </div>

                  {/* Insights */}
                  <div>
                    <h4 className="text-xs font-medium text-white/50 uppercase tracking-wider mb-2">Constats clés</h4>
                    <div className="space-y-2">
                      {aiAnalysis.insights.map((insight, i) => (
                        <div key={i} className="flex gap-2 text-sm">
                          <span className="text-[hsl(var(--suta-purple))] shrink-0">▸</span>
                          <span className="text-white/70">{insight}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div>
                    <h4 className="text-xs font-medium text-white/50 uppercase tracking-wider mb-2">Actions recommandées</h4>
                    <div className="grid gap-2 md:grid-cols-2">
                      {aiAnalysis.actions.map((action, i) => (
                        <div key={i} className="rounded-lg bg-white/5 border border-white/10 p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className={cn('text-xs px-1.5 py-0',
                              action.priority === 'high' ? 'border-red-500/30 text-red-400' :
                              action.priority === 'medium' ? 'border-amber-500/30 text-amber-400' :
                              'border-emerald-500/30 text-emerald-400'
                            )}>
                              {action.priority}
                            </Badge>
                            <span className="text-xs text-white/30 capitalize">{action.type}</span>
                          </div>
                          <p className="text-sm text-white/70">{action.description}</p>
                          <p className="text-xs text-white/40 mt-1">Impact: {action.impact}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {!aiLoading && !aiAnalysis && (
                <p className="text-white/30 text-center py-8">L'analyse IA s'exécutera automatiquement à la sélection du projet</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

/* ── Sub-components ──────────────────────────────── */
function KpiCard({ icon: Icon, label, value, sub, color }: { icon: React.ElementType; label: string; value: string; sub: string; color: string }) {
  return (
    <Card className="bg-white/5 border-white/10">
      <CardContent className="p-4 flex items-start gap-3">
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center bg-white/5', color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-white/40 text-xs">{label}</p>
          <p className="text-white text-lg font-bold">{value}</p>
          <p className="text-white/30 text-xs">{sub}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function InfoItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-white/30 text-xs">{label}</p>
      <p className="text-white/70 text-sm">{value ?? '—'}</p>
    </div>
  );
}
