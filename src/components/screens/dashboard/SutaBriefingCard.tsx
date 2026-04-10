import { useState, useCallback, useMemo } from 'react';
import { Sparkles, RefreshCw, ArrowRight, Zap, Brain, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useAppStore } from '@/stores/useAppStore';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';
import { factCheckAiText } from '@/lib/ai-fact-check';
import { FactCheckBadge } from '@/components/kpi/FactCheckBadge';
import { AiFeedbackButtons } from '@/components/kpi/AiFeedbackButtons';

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object' && 'props' in node) return extractText((node as React.ReactElement).props.children);
  return '';
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-suta`;

const ACTION_PATTERNS: { regex: RegExp; screen: ScreenId }[] = [
  { regex: /(\d+)\s*décisions?/gi, screen: 'historique_decisions' },
  { regex: /(\d+)\s*projets?/gi, screen: 'projets' },
  { regex: /(\d+)\s*risques?\s*critiques?/gi, screen: 'risque' },
  { regex: /(\d+)\s*actions?\s*prioritaires?/gi, screen: 'historique_decisions' },
  { regex: /(\d+[\.,]?\d*)\s*(mds?|milliard)/gi, screen: 'finance' },
  { regex: /budget/gi, screen: 'finance' },
  { regex: /PTA/g, screen: 'pta' },
];

function processActionableText(text: string, navigate: (screen: ScreenId) => void): React.ReactNode[] {
  const matches: { start: number; end: number; text: string; screen: ScreenId }[] = [];
  for (const { regex, screen } of ACTION_PATTERNS) {
    const re = new RegExp(regex.source, regex.flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      matches.push({ start: m.index, end: m.index + m[0].length, text: m[0], screen });
    }
  }
  matches.sort((a, b) => a.start - b.start);
  const filtered: typeof matches = [];
  for (const m of matches) {
    if (filtered.length === 0 || m.start >= filtered[filtered.length - 1].end) filtered.push(m);
  }
  if (filtered.length === 0) return [text];
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  filtered.forEach((m, i) => {
    if (m.start > cursor) parts.push(text.slice(cursor, m.start));
    parts.push(
      <button
        key={`link-${i}`}
        className="inline font-bold text-[hsl(var(--suta-purple))] underline underline-offset-2 decoration-[hsl(var(--suta-purple)/.4)] hover:text-[hsl(var(--suta-purple-dark))] cursor-pointer transition-colors"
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

export function SutaBriefingCard() {
  const { data: stats } = useDashboardStats();
  const { user, setActiveScreen, cockpitMode } = useAppStore();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const firstName = user?.fullName?.split(' ')[0] ?? 'Directeur';
  const isIaMode = cockpitMode === 'ia';

  const factCheckResults = useMemo(() => {
    if (!text || !stats) return [];
    return factCheckAiText(text, stats);
  }, [text, stats]);

  const generate = useCallback(async () => {
    if (!stats || loading) return;
    setLoading(true);
    setText('');

    const prompt = `Tu es SUTA, le copilote IA du cockpit ANSUT. Commence par "Bonjour ${firstName}." puis donne une synthèse exécutive en 3-4 phrases DIRECTES et ACTIONNABLES. Données :
- Health Score : ${stats.healthScore.toFixed(0)}/100
- ${stats.projectsTotal} projets (${stats.projectsEnCours} en cours)
- ${stats.risquesCritiques} risques critiques
- PTA : ${stats.ptaAvancement.toFixed(1)}%
- Budget : ${stats.budgetExecution.toFixed(1)}%
- ${stats.pendingDecisionsCount} décisions en attente
Identifie les 2-3 actions prioritaires avec montants si possible. Termine par une phrase prescriptive ("Je recommande de..."). Sois direct, orienté action, pas descriptif.`;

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
            if (content) { accumulated += content; setText(accumulated); }
          } catch { /* partial */ }
        }
      }
      setHasLoaded(true);
    } catch {
      setText(`Bonjour ${firstName}. Le Health Score est de ${stats.healthScore.toFixed(0)}/100. ${stats.pendingDecisionsCount} décisions sont en attente d'arbitrage. Je recommande de traiter les ${stats.risquesCritiques} risques critiques en priorité.`);
      setHasLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [stats, loading, firstName]);

  if (stats && !hasLoaded && !loading && !text) {
    generate();
  }

  return (
    <div className="suta-border-animated rounded-2xl overflow-hidden bg-card shadow-sm relative">
      {/* Header with gradient liseré */}
      <div className="flex items-center justify-between px-5 pt-5 pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--suta-purple))] shadow-md">
            <Brain className="h-4.5 w-4.5 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              Synthèse SUTA
              <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--suta-purple))]" />
            </h2>
            <p className="text-xs text-muted-foreground">Copilote IA — Point d'entrée décisionnel</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {stats && (
            <Badge variant="outline" className="text-xs rounded-full border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))]">
              <ShieldCheck className="h-2.5 w-2.5 mr-1" />
              Confiance IA : {stats.healthScore >= 60 ? '95%' : stats.healthScore >= 40 ? '87%' : '78%'}
            </Badge>
          )}
          {factCheckResults.length > 0 && (
            <FactCheckBadge results={factCheckResults} className="rounded-full" />
          )}
          <button onClick={generate} disabled={loading} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* Body — AI narrative */}
      <div className="px-5 pb-3">
        {loading && !text ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
            <div className="h-2 w-2 animate-pulse rounded-full bg-[hsl(var(--suta-purple))]" />
            <span className="text-[hsl(var(--suta-purple))]">SUTA analyse la situation…</span>
          </div>
        ) : text ? (
          <div className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground [&_strong]:text-foreground [&_p]:my-1.5">
            <ReactMarkdown
              components={{
                p: ({ children }) => {
                  const textContent = extractText(children);
                  return <p className="my-1.5">{processActionableText(textContent, setActiveScreen)}</p>;
                },
              }}
            >{text}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-6">Chargement…</p>
        )}
      </div>

      {/* Feedback + Action buttons */}
      <div className="px-5 pb-5 space-y-2">
        {text && !loading && (
          <AiFeedbackButtons module="accueil" responseText={text} />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setActiveScreen('historique_decisions')}
            className="rounded-full bg-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple-dark))] text-white font-semibold text-xs px-5 shadow-md"
          >
            <Zap className="h-3.5 w-3.5 mr-1.5" />
            Appliquer la Priorisation SUTA
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveScreen('historique_decisions')}
            className="rounded-full text-xs border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple)/.08)]"
          >
            <Sparkles className="h-3 w-3 mr-1" />
            {stats?.pendingDecisionsCount ?? 0} Actions Prioritaires
            <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
