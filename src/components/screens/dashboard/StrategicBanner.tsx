import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Brain, RefreshCw, Sparkles, TrendingDown, Gavel, Target, Calendar, AlertTriangle, ShieldCheck, Clock, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useAppStore } from '@/stores/useAppStore';
import { supabase } from '@/integrations/supabase/client';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';
import { differenceInDays, differenceInHours, parseISO, format } from 'date-fns';
import { fr } from 'date-fns/locale';

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-suta`;

/* ── KPI Chip (glassmorphism) ──────────────────────────────── */

interface ChipProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  variant?: 'default' | 'warning' | 'danger' | 'suta';
}

function KpiChip({ icon, label, value, variant = 'default' }: ChipProps) {
  const variantClasses: Record<string, string> = {
    default: 'bg-white/10 border-white/15 text-white',
    warning: 'bg-[hsl(var(--ansut-warning)/.15)] border-[hsl(var(--ansut-warning)/.3)] text-[hsl(var(--ansut-warning))]',
    danger: 'bg-[hsl(var(--destructive)/.15)] border-[hsl(var(--destructive)/.3)] text-[hsl(var(--ansut-danger-light))]',
    suta: 'bg-[hsl(var(--suta-purple)/.15)] border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple-light))]',
  };

  return (
    <div className={cn(
      'flex items-center gap-2 rounded-full border px-3 py-1.5 backdrop-blur-md text-xs font-medium transition-colors',
      variantClasses[variant],
    )}>
      {icon}
      <span className="opacity-80">{label}</span>
      <span className="font-bold">{value}</span>
    </div>
  );
}

/* ── Mini circular gauge ──────────────────────────────────── */

function MiniGauge({ value, size = 28 }: { value: number; size?: number }) {
  const r = (size - 4) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.min(value, 100) / 100) * circumference;

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={3} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke="hsl(var(--suta-purple))"
        strokeWidth={3} strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
      />
    </svg>
  );
}

/* ── Data Confidence Indicator ────────────────────────────── */

function DataConfidenceBadge() {
  const { data: lastSync } = useQuery({
    queryKey: ['data-confidence'],
    queryFn: async () => {
      const { data } = await supabase
        .from('d365_sync_history')
        .select('completed_at, status')
        .eq('status', 'success')
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    staleTime: 60_000,
  });

  const hoursAgo = lastSync?.completed_at
    ? differenceInHours(new Date(), parseISO(lastSync.completed_at))
    : null;

  let label = 'Données fiables';
  let colorClass = 'bg-primary/20 text-primary';
  let Icon = ShieldCheck;

  if (hoursAgo === null || hoursAgo > 24) {
    label = 'Données à actualiser';
    colorClass = 'bg-[hsl(var(--destructive)/.2)] text-[hsl(var(--destructive))]';
    Icon = ShieldAlert;
  } else if (hoursAgo > 6) {
    label = 'Données récentes';
    colorClass = 'bg-[hsl(var(--ansut-warning)/.2)] text-[hsl(var(--ansut-warning))]';
    Icon = ShieldCheck;
  }

  const tooltipText = lastSync?.completed_at
    ? `Dernière synchro réussie : ${format(parseISO(lastSync.completed_at), 'dd MMM yyyy à HH:mm', { locale: fr })}`
    : 'Aucune synchronisation trouvée';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn('flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs cursor-help', colorClass)}>
            <Icon className="h-3 w-3" />
            {label}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ── Actionable text processor ────────────────────────────── */

const ACTION_PATTERNS: { regex: RegExp; screen: ScreenId }[] = [
  { regex: /(\d+)\s*décisions?/gi, screen: 'historique_decisions' },
  { regex: /(\d+)\s*projets?/gi, screen: 'projets' },
  { regex: /(\d+)\s*risques?\s*critiques?/gi, screen: 'risque' },
  { regex: /(\d+)\s*objectifs?/gi, screen: 'pta' },
  { regex: /(\d+)\s*alertes?/gi, screen: 'alertes_strategiques' },
  { regex: /budget/gi, screen: 'finance' },
  { regex: /PTA/g, screen: 'pta' },
];

function processActionableText(
  text: string,
  navigate: (screen: ScreenId) => void,
): React.ReactNode[] {
  // Find all matches with positions
  const matches: { start: number; end: number; text: string; screen: ScreenId }[] = [];
  for (const { regex, screen } of ACTION_PATTERNS) {
    const re = new RegExp(regex.source, regex.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({ start: m.index, end: m.index + m[0].length, text: m[0], screen });
    }
  }

  // Sort and deduplicate overlapping
  matches.sort((a, b) => a.start - b.start);
  const filtered: typeof matches = [];
  for (const m of matches) {
    if (filtered.length === 0 || m.start >= filtered[filtered.length - 1].end) {
      filtered.push(m);
    }
  }

  if (filtered.length === 0) return [text];

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  filtered.forEach((m, i) => {
    if (m.start > cursor) parts.push(text.slice(cursor, m.start));
    parts.push(
      <button
        key={`action-${i}`}
        className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-bold text-[hsl(var(--suta-purple-light))] underline underline-offset-2 decoration-[hsl(var(--suta-purple-light)/.5)] hover:bg-white/10 transition-colors cursor-pointer"
        onClick={(e) => { e.stopPropagation(); navigate(m.screen); }}
      >
        {m.text}
      </button>
    );
    cursor = m.end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

/* ── Main Banner ─────────────────────────────────────────── */

export function StrategicBanner() {
  const { data: stats } = useDashboardStats();
  const { user, setActiveScreen } = useAppStore();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const firstName = user?.fullName?.split(' ')[0] ?? 'Directeur';

  // AG countdown
  const { data: agEvent } = useQuery({
    queryKey: ['next-ag'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('governance_calendar')
        .select('due_date')
        .eq('event_type', 'AG')
        .gte('due_date', today)
        .order('due_date', { ascending: true })
        .limit(1)
        .maybeSingle();
      return data;
    },
    staleTime: 60_000,
  });

  // Unread alerts count
  const { data: alertCount } = useQuery({
    queryKey: ['unread-alerts-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('kpi_alerts')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  const agDaysLeft = agEvent?.due_date
    ? differenceInDays(parseISO(agEvent.due_date), new Date())
    : null;

  const generate = useCallback(async () => {
    if (!stats || loading) return;
    setLoading(true);
    setText('');

    const prompt = `Tu es SUTA, le copilote IA du cockpit ANSUT. Commence ta réponse par "Bonjour ${firstName}." puis donne une synthèse exécutive en 3-4 phrases directes et actionnables basée sur ces données :
- ${stats.projectsTotal} projets dont ${stats.projectsEnCours} en cours
- ${stats.risquesCritiques} risques critiques sur ${stats.risquesTotal} total
- Avancement PTA : ${stats.ptaAvancement.toFixed(1)}% (${stats.ptaObjectifs} objectifs)
- Exécution budgétaire : ${stats.budgetExecution.toFixed(1)}%
- Health Score global : ${stats.healthScore.toFixed(0)}/100
- ${stats.pendingDecisionsCount} décisions en attente

Termine par 2-3 actions prioritaires numérotées. Sois direct et orienté décision, pas descriptif.`;

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [{ role: 'user', content: prompt }], module: 'accueil' }),
      });

      if (!resp.ok || !resp.body) throw new Error('Stream failed');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              accumulated += content;
              setText(accumulated);
            }
          } catch { /* partial */ }
        }
      }
      setHasLoaded(true);
    } catch (e) {
      console.error('StrategicBanner error:', e);
      setText(`Bonjour ${firstName}. Impossible de générer la synthèse IA pour le moment.`);
      setHasLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [stats, loading, firstName]);

  if (stats && !hasLoaded && !loading && !text) {
    generate();
  }

  const healthLevel = (stats?.healthScore ?? 0) >= 60 ? 'Vigilance modérée' : 'Vigilance requise';
  const healthVariant = (stats?.healthScore ?? 0) >= 60 ? 'warning' as const : 'danger' as const;

  return (
    <div
      className="relative overflow-hidden rounded-2xl shadow-lg"
      style={{
        background: 'var(--gradient-kpi-hero)',
        boxShadow: 'var(--suta-glow)',
      }}
    >
      {/* Decorative shapes */}
      <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[hsl(var(--suta-purple)/.06)]" />
      <div className="absolute -left-8 -bottom-8 h-40 w-40 rounded-full bg-[hsl(var(--suta-purple)/.04)]" />

      <div className="relative p-6">
        {/* Header row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--suta-purple))] shadow-md">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                Copilote SUTA
                <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--suta-purple-light))]" />
              </h2>
              <p className="text-xs text-white/50">Intelligence Artificielle — Cockpit Décisionnel</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-white/60 hover:text-white hover:bg-white/10"
            onClick={generate}
            disabled={loading}
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* AI text body — with inline actionable links */}
        <div className="mb-5 min-h-[48px]">
          {loading && !text ? (
            <div className="flex items-center gap-2 text-sm text-white/60">
              <div className="h-2 w-2 animate-pulse rounded-full bg-[hsl(var(--suta-purple))]" />
              SUTA analyse la situation…
            </div>
          ) : text ? (
            <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed text-white/90 [&_strong]:text-white [&_p]:my-1">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="my-1">{processActionableText(String(children), setActiveScreen)}</p>,
                }}
              >{text}</ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-white/50">Chargement des données…</p>
          )}
        </div>

        {/* KPI Chips row */}
        {stats && (
          <div className="flex flex-wrap gap-2 mb-4">
            <KpiChip
              icon={<TrendingDown className="h-3.5 w-3.5" />}
              label=""
              value={healthLevel}
              variant={healthVariant}
            />
            <KpiChip
              icon={<Gavel className="h-3.5 w-3.5" />}
              label=""
              value={`${stats.pendingDecisionsCount} décisions`}
              variant={stats.pendingDecisionsCount > 0 ? 'warning' : 'default'}
            />
            <KpiChip
              icon={<MiniGauge value={stats.ptaAvancement} />}
              label="Plan 2030 —"
              value={`${stats.ptaAvancement.toFixed(0)}%`}
              variant="suta"
            />
            {agDaysLeft !== null && (
              <KpiChip
                icon={<Calendar className="h-3.5 w-3.5" />}
                label="AG"
                value={`J-${Math.max(0, agDaysLeft)}`}
                variant={agDaysLeft <= 30 ? 'warning' : 'default'}
              />
            )}
            {(alertCount ?? 0) > 0 && (
              <KpiChip
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                label=""
                value={`${alertCount} alertes`}
                variant="danger"
              />
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-white/40 border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3 w-3" />
            Dernière actualisation : {new Date().toLocaleDateString('fr-FR')}
          </div>
          <DataConfidenceBadge />
        </div>
      </div>
    </div>
  );
}
