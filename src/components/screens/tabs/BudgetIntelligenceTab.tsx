import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  Brain, AlertTriangle, TrendingUp, MessageSquare, Send,
  Loader2, Shield, CheckCircle2, XCircle, ArrowRight,
  Sparkles, Target, Zap, BarChart3, RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const FUNC_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/budget-intelligence`;

type Msg = { role: 'user' | 'assistant'; content: string };

interface BudgetAlert {
  level: 'critical' | 'warning' | 'info';
  title: string;
  direction?: string;
  programme?: string;
  description: string;
  impact_fcfa?: number;
  recommendation: string;
}

interface DirectionAnalysis {
  direction: string;
  health_score: number;
  status: 'excellent' | 'good' | 'warning' | 'critical';
  strengths: string[];
  risks: string[];
  recommendations: string[];
  potential_savings?: number;
}

interface SimulationResult {
  scenario_title: string;
  verdict: 'recommended' | 'with_reserves' | 'not_recommended';
  verdict_reason: string;
  impact_score: number;
  affected_directions: Array<{ direction: string; impact: string; change_pct?: number }>;
  risks: string[];
  opportunities: string[];
  projected_execution_rate?: number;
}

// ─── Alerts Tab ───
function AlertsTab() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['budget-alerts-ai'],
    queryFn: async () => {
      const resp = await fetch(FUNC_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: 'alerts' }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'Erreur');
      }
      return resp.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const alerts: BudgetAlert[] = data?.result?.alerts ?? [];
  const summary = data?.result?.summary ?? '';

  const levelConfig = {
    critical: { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-l-destructive', badge: 'destructive' as const },
    warning: { icon: AlertTriangle, color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-l-orange-500', badge: 'secondary' as const },
    info: { icon: CheckCircle2, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-l-blue-500', badge: 'outline' as const },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">Alertes Prédictives SUTA</h3>
          {alerts.length > 0 && (
            <Badge variant="destructive" className="text-xs">{alerts.filter(a => a.level === 'critical').length} critiques</Badge>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isLoading} className="gap-1">
          <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
          Actualiser
        </Button>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12 gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">SUTA analyse le budget…</span>
        </div>
      )}

      {!isLoading && summary && (
        <Card className="border-l-4 border-l-primary bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-2">
              <Brain className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-sm text-foreground">{summary}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {alerts.map((alert, i) => {
          const config = levelConfig[alert.level];
          const Icon = config.icon;
          return (
            <Card key={i} className={cn('border-l-4', config.border, config.bg)}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', config.color)} />
                    <div>
                      <p className="font-medium text-sm text-foreground">{alert.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {alert.direction && <Badge variant="outline" className="text-xs">{alert.direction}</Badge>}
                    {alert.programme && <Badge variant="outline" className="text-xs">{alert.programme}</Badge>}
                  </div>
                </div>
                <div className="flex items-center gap-2 pl-6">
                  <ArrowRight className="h-3 w-3 text-primary shrink-0" />
                  <p className="text-xs text-primary font-medium">{alert.recommendation}</p>
                </div>
                {alert.impact_fcfa != null && alert.impact_fcfa > 0 && (
                  <p className="text-xs text-muted-foreground pl-6">
                    Impact estimé : {(alert.impact_fcfa / 1_000_000).toFixed(0)} MFCFA
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Direction Analysis Tab ───
function DirectionAnalysisTab() {
  const [selectedDir, setSelectedDir] = useState<string | null>(null);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['budget-direction-analysis', selectedDir],
    queryFn: async () => {
      const resp = await fetch(FUNC_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: 'analyze-direction', scenario: { direction: selectedDir } }),
      });
      if (!resp.ok) throw new Error('Erreur analyse');
      return resp.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const analyses: DirectionAnalysis[] = data?.result?.analyses ?? [];
  const globalRec = data?.result?.global_recommendation ?? '';

  const statusConfig = {
    excellent: { color: 'text-emerald-600', bg: 'bg-emerald-500' },
    good: { color: 'text-blue-600', bg: 'bg-blue-500' },
    warning: { color: 'text-orange-500', bg: 'bg-orange-500' },
    critical: { color: 'text-destructive', bg: 'bg-destructive' },
  };

  const directions = ['DDIR', 'DFC', 'DJMG', 'DRHC', 'DG', 'DSIS', 'DTDI'];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-foreground">Analyse par Direction</h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 flex-wrap">
            <Badge
              variant={selectedDir === null ? 'default' : 'outline'}
              className="cursor-pointer text-xs"
              onClick={() => setSelectedDir(null)}
            >Toutes</Badge>
            {directions.map(d => (
              <Badge
                key={d}
                variant={selectedDir === d ? 'default' : 'outline'}
                className="cursor-pointer text-xs"
                onClick={() => setSelectedDir(d)}
              >{d}</Badge>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isLoading} className="gap-1">
            <RefreshCw className={cn('h-3 w-3', isLoading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12 gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">SUTA analyse les directions…</span>
        </div>
      )}

      {!isLoading && globalRec && (
        <Card className="border-l-4 border-l-primary bg-primary/5">
          <CardContent className="p-4 flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-sm text-foreground">{globalRec}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {analyses.map((a, i) => {
          const cfg = statusConfig[a.status] || statusConfig.good;
          return (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">{a.direction}</CardTitle>
                  <div className="flex items-center gap-2">
                    <span className={cn('text-xs font-medium', cfg.color)}>{a.status.toUpperCase()}</span>
                    <div className="w-12">
                      <Progress value={a.health_score} className="h-1.5" />
                    </div>
                    <span className="text-xs font-bold text-foreground">{a.health_score}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {a.strengths.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-emerald-600 mb-1">✅ Forces</p>
                    {a.strengths.map((s, j) => (
                      <p key={j} className="text-xs text-muted-foreground">• {s}</p>
                    ))}
                  </div>
                )}
                {a.risks.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-destructive mb-1">⚠️ Risques</p>
                    {a.risks.map((r, j) => (
                      <p key={j} className="text-xs text-muted-foreground">• {r}</p>
                    ))}
                  </div>
                )}
                {a.recommendations.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-primary mb-1">💡 Recommandations</p>
                    {a.recommendations.map((r, j) => (
                      <p key={j} className="text-xs text-primary/80">• {r}</p>
                    ))}
                  </div>
                )}
                {a.potential_savings != null && a.potential_savings > 0 && (
                  <p className="text-xs text-emerald-600 font-medium">
                    💰 Économies potentielles : {(a.potential_savings / 1_000_000).toFixed(0)} MFCFA
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Simulation Tab ───
function SimulationTab() {
  const [scenarioText, setScenarioText] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const quickScenarios = [
    'Réallouer 500M du Backbone vers les Last Miles',
    'Réduire les charges de fonctionnement de 10%',
    'Doubler le budget PEUB pour les bacheliers',
    'Reporter 1 Mrd du projet Allumage RNHD à 2027',
  ];

  const simulate = async (text: string) => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const resp = await fetch(FUNC_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: 'simulate', scenario: { description: text } }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'Erreur simulation');
      }
      const data = await resp.json();
      setResult(data.result);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const verdictConfig = {
    recommended: { label: '✅ Recommandé', color: 'text-emerald-600', bg: 'bg-emerald-500/10', border: 'border-emerald-500' },
    with_reserves: { label: '⚠️ Avec réserves', color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500' },
    not_recommended: { label: '❌ Déconseillé', color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive' },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Zap className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">Simulation de Scénarios</h3>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <Textarea
            placeholder="Décrivez votre scénario budgétaire... Ex: 'Que se passe-t-il si on transfère 500M du Backbone vers les e-Services ?'"
            value={scenarioText}
            onChange={(e) => setScenarioText(e.target.value)}
            rows={3}
            className="text-sm"
          />
          <div className="flex items-center gap-2 flex-wrap">
            <Button onClick={() => simulate(scenarioText)} disabled={loading || !scenarioText.trim()} className="gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Simulation en cours…' : 'Simuler'}
            </Button>
            <span className="text-xs text-muted-foreground">ou essayez :</span>
            {quickScenarios.map((s, i) => (
              <Badge
                key={i}
                variant="outline"
                className="cursor-pointer text-xs hover:bg-primary/10 transition-colors"
                onClick={() => { setScenarioText(s); simulate(s); }}
              >{s}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card className={cn('border-l-4', verdictConfig[result.verdict]?.border)}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">{result.scenario_title}</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={cn('text-xs', verdictConfig[result.verdict]?.color)}>
                  {verdictConfig[result.verdict]?.label}
                </Badge>
                <span className="text-xs font-bold text-foreground">Impact: {result.impact_score}/10</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-foreground">{result.verdict_reason}</p>

            {result.projected_execution_rate != null && (
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">Taux d'exécution projeté :</span>
                <Progress value={result.projected_execution_rate} className="flex-1 h-2" />
                <span className="text-xs font-bold text-foreground">{result.projected_execution_rate}%</span>
              </div>
            )}

            {result.affected_directions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-1">Directions impactées</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.affected_directions.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs bg-muted/30 rounded-md px-2 py-1.5">
                      <Badge variant="outline" className="text-xs">{d.direction}</Badge>
                      <span className="text-muted-foreground">{d.impact}</span>
                      {d.change_pct != null && (
                        <span className={cn('font-medium', d.change_pct > 0 ? 'text-emerald-600' : 'text-destructive')}>
                          {d.change_pct > 0 ? '+' : ''}{d.change_pct}%
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {result.risks.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-destructive mb-1">⚠️ Risques</p>
                  {result.risks.map((r, i) => <p key={i} className="text-xs text-muted-foreground">• {r}</p>)}
                </div>
              )}
              {result.opportunities.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-emerald-600 mb-1">✅ Opportunités</p>
                  {result.opportunities.map((o, i) => <p key={i} className="text-xs text-muted-foreground">• {o}</p>)}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── Chat Tab ───
function BudgetChatTab() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const quickQuestions = [
    'Quelle direction a le budget le plus concentré ?',
    'Quel programme est le plus sous-consommé ?',
    'Comment optimiser les charges de fonctionnement ?',
    'Quels sont les risques budgétaires majeurs ?',
  ];

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: 'user', content: text };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput('');
    setIsLoading(true);

    let assistantSoFar = '';
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant') {
          return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
        }
        return [...prev, { role: 'assistant', content: assistantSoFar }];
      });
    };

    try {
      const resp = await fetch(FUNC_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: 'chat', messages: newMsgs }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || 'Erreur');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let nlIdx: number;
        while ((nlIdx = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, nlIdx);
          buffer = buffer.slice(nlIdx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ') || line.startsWith(':') || !line.trim()) continue;
          const json = line.slice(6).trim();
          if (json === '[DONE]') break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsert(content);
          } catch {
            buffer = line + '\n' + buffer;
            break;
          }
        }
      }
    } catch (e: any) {
      toast.error(e.message);
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ ${e.message}` }]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">Chat Budget SUTA</h3>
        <Badge variant="outline" className="text-xs">Contextuel</Badge>
      </div>

      {messages.length === 0 && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              <p className="text-sm font-medium text-foreground">SUTA connaît toutes vos lignes budgétaires 2026</p>
            </div>
            <p className="text-xs text-muted-foreground">Posez vos questions sur le budget, les directions, les programmes ou demandez des optimisations.</p>
            <div className="flex flex-wrap gap-1.5">
              {quickQuestions.map((q, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="cursor-pointer text-xs hover:bg-primary/10 transition-colors"
                  onClick={() => send(q)}
                >{q}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ScrollArea className="h-[400px] rounded-lg border bg-card p-3">
        <div className="space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cn(
                'max-w-[85%] rounded-xl px-3 py-2 text-sm',
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-foreground'
              )}>
                {m.role === 'assistant' ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  </div>
                ) : m.content}
              </div>
            </div>
          ))}
          {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-xl px-3 py-2 flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                <span className="text-xs text-muted-foreground">SUTA analyse…</span>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      <div className="flex gap-2">
        <Input
          placeholder="Posez votre question budgétaire…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send(input)}
          disabled={isLoading}
          className="text-sm"
        />
        <Button onClick={() => send(input)} disabled={isLoading || !input.trim()} size="icon">
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

// ─── Main Component ───
export function BudgetIntelligenceTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Brain className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">SUTA Budget Intelligence</h2>
          <p className="text-xs text-muted-foreground">Gestion intelligente du budget 2026 · Alertes prédictives · Simulation · Analyse IA</p>
        </div>
      </div>

      <Tabs defaultValue="alerts">
        <TabsList>
          <TabsTrigger value="alerts" className="gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Alertes
          </TabsTrigger>
          <TabsTrigger value="analysis" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Directions
          </TabsTrigger>
          <TabsTrigger value="simulation" className="gap-1.5">
            <Zap className="h-3.5 w-3.5" />
            Simulation
          </TabsTrigger>
          <TabsTrigger value="chat" className="gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" />
            Chat Budget
          </TabsTrigger>
        </TabsList>
        <TabsContent value="alerts"><AlertsTab /></TabsContent>
        <TabsContent value="analysis"><DirectionAnalysisTab /></TabsContent>
        <TabsContent value="simulation"><SimulationTab /></TabsContent>
        <TabsContent value="chat"><BudgetChatTab /></TabsContent>
      </Tabs>
    </div>
  );
}
