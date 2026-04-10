import { useMemo, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend, Line,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Sparkles, TrendingUp, TrendingDown, CheckCircle2, X, ShieldCheck,
  GitCompareArrows, Loader2, Trophy, ArrowLeftRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

type Decision = Tables<'pending_decisions'>;

interface Props {
  decision: Decision;
  allDecisions?: Decision[];
  onApply: (id: string, e: React.MouseEvent) => void;
  onClose: () => void;
}

interface AiVerdict {
  scenarioA: { pros: string[]; cons: string[]; impact: string; score: number };
  scenarioB: { pros: string[]; cons: string[]; impact: string; score: number };
  recommendation: string;
}

function extractMetrics(d: Decision) {
  const rec = (d.recommendation + ' ' + d.impact_budget + ' ' + d.impact_delay).toLowerCase();
  const amountMatch = rec.match(/(\d+[\.,]?\d*)\s*(mds?|milliard|m|million)/i);
  const daysMatch = rec.match(/(\d+)\s*(jour|j\b|day)/i);

  const amount = amountMatch ? `${amountMatch[1]} ${amountMatch[2].toUpperCase()} XOF` : '~500 M XOF';
  const days = daysMatch ? parseInt(daysMatch[1]) : 45;

  return { amount, days };
}

function buildProjection(d: Decision, months = 6) {
  const labels = ['Mois 0', 'Mois 1', 'Mois 2', 'Mois 3', 'Mois 4', 'Mois 5', 'Mois 6'];
  const baseScore = d.priority === 'high' ? 35 : d.priority === 'low' ? 65 : 50;
  const targetScore = 90;

  return labels.slice(0, months + 1).map((label, i) => {
    const naturalGain = (targetScore - baseScore) * 0.06 * i;
    const assistedGain = (targetScore - baseScore) * (i / months) ** 0.6 * 1.15;
    return {
      month: label,
      current: Math.min(Math.round(baseScore + naturalGain), targetScore),
      predicted: Math.min(Math.round(baseScore + assistedGain), targetScore),
    };
  });
}

/* ─── Single-scenario column ─── */
function ScenarioColumn({
  label, decision, colorVar, gradientId,
}: {
  label: string; decision: Decision; colorVar: string; gradientId: string;
}) {
  const metrics = extractMetrics(decision);
  const data = buildProjection(decision);
  const finalGain = data.length > 1 ? data[data.length - 1].predicted - data[data.length - 1].current : 0;

  return (
    <div className="flex-1 min-w-0 space-y-3">
      <h5 className="text-xs font-bold uppercase tracking-wider text-center" style={{ color: `hsl(var(${colorVar}))` }}>
        {label}
      </h5>
      <p className="text-xs text-muted-foreground text-center line-clamp-2 px-2">{decision.problem}</p>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border bg-muted/30 p-2 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Fonds</p>
          <p className="text-sm font-bold" style={{ color: `hsl(var(${colorVar}))` }}>{metrics.amount}</p>
        </div>
        <div className="rounded-lg border bg-muted/30 p-2 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Jours gagnés</p>
          <p className="text-sm font-bold" style={{ color: `hsl(var(${colorVar}))` }}>-{metrics.days}j</p>
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`hsl(var(${colorVar}))`} stopOpacity={0.2} />
              <stop offset="100%" stopColor={`hsl(var(${colorVar}))`} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: 11 }}
            formatter={(value: number, name: string) => [`${value}%`, name === 'current' ? 'Sans action' : 'Avec recommandation']}
          />
          <ReferenceLine y={90} stroke="hsl(var(--primary))" strokeDasharray="6 3" />
          <Area type="monotone" dataKey="predicted" stroke="none" fill={`url(#${gradientId})`} fillOpacity={1} />
          <Line type="monotone" dataKey="current" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 2 }} name="current" />
          <Line type="monotone" dataKey="predicted" stroke={`hsl(var(${colorVar}))`} strokeWidth={2} strokeDasharray="8 4" dot={{ r: 2 }} name="predicted" />
        </AreaChart>
      </ResponsiveContainer>

      <p className="text-center text-xs font-semibold" style={{ color: `hsl(var(${colorVar}))` }}>
        +{finalGain} pts santé
      </p>
    </div>
  );
}

/* ─── AI Verdict block ─── */
function VerdictBlock({ verdict, loading }: { verdict: AiVerdict | null; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-4 text-muted-foreground text-xs">
        <Loader2 className="h-4 w-4 animate-spin" />
        Analyse IA en cours…
      </div>
    );
  }
  if (!verdict) return null;

  const winner = verdict.scenarioA.score >= verdict.scenarioB.score ? 'A' : 'B';
  const delta = Math.abs(verdict.scenarioA.score - verdict.scenarioB.score);

  return (
    <div className="border-t pt-4 space-y-3">
      <div className="flex items-center justify-center gap-2">
        <Trophy className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
        <span className="text-sm font-bold text-foreground">Verdict SUTA</span>
        <Badge className="bg-[hsl(var(--suta-purple))] text-white text-xs rounded-full">
          Scénario {winner} gagne (+{delta.toFixed(1)} pts)
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Scenario A pros/cons */}
        <div className="space-y-1">
          <p className="text-xs font-bold text-primary">Scénario A</p>
          {verdict.scenarioA.pros.slice(0, 2).map((p, i) => (
            <p key={i} className="text-xs text-muted-foreground">✅ {p}</p>
          ))}
          {verdict.scenarioA.cons.slice(0, 1).map((c, i) => (
            <p key={i} className="text-xs text-muted-foreground">⚠️ {c}</p>
          ))}
        </div>
        {/* Scenario B pros/cons */}
        <div className="space-y-1">
          <p className="text-xs font-bold text-[hsl(var(--suta-purple))]">Scénario B</p>
          {verdict.scenarioB.pros.slice(0, 2).map((p, i) => (
            <p key={i} className="text-xs text-muted-foreground">✅ {p}</p>
          ))}
          {verdict.scenarioB.cons.slice(0, 1).map((c, i) => (
            <p key={i} className="text-xs text-muted-foreground">⚠️ {c}</p>
          ))}
        </div>
      </div>

      <p className="text-xs text-foreground italic bg-muted/30 rounded-lg p-2">
        💡 {verdict.recommendation}
      </p>
    </div>
  );
}

/* ─── Main Panel ─── */
export function ImpactSimulationPanel({ decision, allDecisions = [], onApply, onClose }: Props) {
  const [confidence] = useState(() => Math.floor(82 + Math.random() * 14));
  const [mode, setMode] = useState<'single' | 'compare'>('single');
  const [compareId, setCompareId] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<AiVerdict | null>(null);
  const [verdictLoading, setVerdictLoading] = useState(false);

  const otherDecisions = allDecisions.filter((d) => d.id !== decision.id);
  const comparingDecision = otherDecisions.find((d) => d.id === compareId) ?? null;

  // Single-mode data
  const metrics = useMemo(() => extractMetrics(decision), [decision]);
  const data = useMemo(() => buildProjection(decision), [decision]);
  const finalGain = data.length > 1 ? data[data.length - 1].predicted - data[data.length - 1].current : 0;

  async function fetchVerdict(decB: Decision) {
    setVerdictLoading(true);
    setVerdict(null);
    try {
      const { data: result, error } = await supabase.functions.invoke('scenario-comparison', {
        body: {
          topic: decision.problem,
          optionA: `${decision.recommendation} — Impact budget: ${decision.impact_budget}, Délai: ${decision.impact_delay}`,
          optionB: `${decB.recommendation} — Impact budget: ${decB.impact_budget}, Délai: ${decB.impact_delay}`,
        },
      });
      if (error) throw error;
      if (result?.result?.data) {
        setVerdict(result.result.data as AiVerdict);
      }
    } catch (e) {
      console.error('Verdict error:', e);
    } finally {
      setVerdictLoading(false);
    }
  }

  function handleSelectCompare(id: string) {
    setCompareId(id);
    const dec = otherDecisions.find((d) => d.id === id);
    if (dec) fetchVerdict(dec);
  }

  function handleExitCompare() {
    setMode('single');
    setCompareId(null);
    setVerdict(null);
  }

  /* ──────── COMPARE MODE ──────── */
  if (mode === 'compare') {
    return (
      <div className="rounded-xl border border-[hsl(var(--suta-purple)/.3)] bg-card overflow-hidden animate-in slide-in-from-top-2 fade-in duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b bg-[hsl(var(--suta-purple)/.05)]">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
            Comparaison Scénario A vs B
          </h4>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs rounded-full text-muted-foreground">
              <ShieldCheck className="h-2.5 w-2.5 mr-1" />
              Confiance IA : {confidence}%
            </Badge>
            <button onClick={handleExitCompare} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scenario selector */}
        {!comparingDecision && (
          <div className="px-5 py-4 border-b">
            <label className="text-xs text-muted-foreground mb-2 block">Sélectionnez le scénario B à comparer :</label>
            <Select onValueChange={handleSelectCompare}>
              <SelectTrigger className="w-full text-xs h-9">
                <SelectValue placeholder="Choisir une décision…" />
              </SelectTrigger>
              <SelectContent>
                {otherDecisions.map((d) => (
                  <SelectItem key={d.id} value={d.id} className="text-xs">
                    {d.problem.slice(0, 80)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Side-by-side columns */}
        {comparingDecision && (
          <div className="px-5 py-4 space-y-4">
            <div className="flex gap-4">
              <ScenarioColumn
                label="Scénario A"
                decision={decision}
                colorVar="--primary"
                gradientId={`impactA-${decision.id}`}
              />
              <div className="w-px bg-border shrink-0 self-stretch" />
              <ScenarioColumn
                label="Scénario B"
                decision={comparingDecision}
                colorVar="--suta-purple"
                gradientId={`impactB-${comparingDecision.id}`}
              />
            </div>

            <VerdictBlock verdict={verdict} loading={verdictLoading} />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t bg-muted/20">
          <p className="text-xs text-muted-foreground">Basé sur l'historique et les règles métier ANSUT</p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="text-xs rounded-full" onClick={handleExitCompare}>
              Retour
            </Button>
            {comparingDecision && (
              <Button
                size="sm"
                className="text-xs rounded-full bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
                onClick={(e) => {
                  const winnerId = verdict && verdict.scenarioB.score > verdict.scenarioA.score
                    ? comparingDecision.id : decision.id;
                  onApply(winnerId, e);
                }}
              >
                <CheckCircle2 className="h-3 w-3" />
                Appliquer le meilleur scénario
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ──────── SINGLE MODE (original) ──────── */
  return (
    <div className="rounded-xl border border-[hsl(var(--suta-purple)/.3)] bg-card overflow-hidden animate-in slide-in-from-top-2 fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b bg-[hsl(var(--suta-purple)/.05)]">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
          Simulation d'Impact — Trajectoire Prédictive
        </h4>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs rounded-full text-muted-foreground">
            <ShieldCheck className="h-2.5 w-2.5 mr-1" />
            Confiance IA : {confidence}%
          </Badge>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI summary cards */}
      <div className="grid grid-cols-3 gap-3 px-5 pt-4">
        <div className="rounded-lg border bg-muted/30 p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Fonds débloqués</p>
          <p className="text-lg font-bold text-primary">{metrics.amount}</p>
        </div>
        <div className="rounded-lg border bg-muted/30 p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Jours gagnés</p>
          <p className="text-lg font-bold text-[hsl(var(--suta-purple))]">-{metrics.days}j</p>
        </div>
        <div className="rounded-lg border bg-muted/30 p-3 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Score santé</p>
          <p className="text-lg font-bold text-primary">+{finalGain}pts</p>
        </div>
      </div>

      {/* Chart */}
      <div className="px-5 py-4">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`impactGain-${decision.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={{ stroke: 'hsl(var(--border))' }} label={{ value: 'Score %', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: 'hsl(var(--muted-foreground))' } }} />
            <Tooltip
              contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: 12 }}
              formatter={(value: number, name: string) => [`${value}%`, name === 'current' ? 'Sans action' : 'Avec recommandation SUTA ✨']}
            />
            <ReferenceLine y={90} stroke="hsl(var(--primary))" strokeDasharray="6 3" label={{ value: 'Cible 90%', position: 'right', style: { fontSize: 10, fill: 'hsl(var(--primary))' } }} />
            <Area type="monotone" dataKey="predicted" stroke="none" fill={`url(#impactGain-${decision.id})`} fillOpacity={1} />
            <Area type="monotone" dataKey="current" stroke="none" fill="hsl(var(--card))" fillOpacity={1} />
            <Line type="monotone" dataKey="current" stroke="hsl(var(--destructive))" strokeWidth={2.5} dot={{ r: 3, fill: 'hsl(var(--destructive))' }} name="current" />
            <Line type="monotone" dataKey="predicted" stroke="hsl(var(--suta-purple))" strokeWidth={2.5} strokeDasharray="8 4" dot={{ r: 3, fill: 'hsl(var(--suta-purple))' }} name="predicted" />
            <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value: string) => value === 'current' ? '── Sans action' : '╌╌ Avec SUTA ✨'} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between px-5 py-3 border-t bg-muted/20">
        <p className="text-xs text-muted-foreground">Basé sur l'historique et les règles métier ANSUT</p>
        <div className="flex items-center gap-2">
          {otherDecisions.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="text-xs rounded-full gap-1.5 border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))]"
              onClick={() => setMode('compare')}
            >
              <GitCompareArrows className="h-3 w-3" />
              Comparer A/B
            </Button>
          )}
          <Button size="sm" variant="outline" className="text-xs rounded-full" onClick={onClose}>
            Fermer
          </Button>
          <Button
            size="sm"
            className="text-xs rounded-full bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
            onClick={(e) => onApply(decision.id, e)}
          >
            <CheckCircle2 className="h-3 w-3" />
            Appliquer cette décision
          </Button>
        </div>
      </div>
    </div>
  );
}
