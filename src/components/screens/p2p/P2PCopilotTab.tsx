import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Brain, AlertTriangle, TrendingUp, DollarSign, Users, Send, Loader2,
  Target, ShieldAlert, Sparkles, ArrowUpRight, MessageSquare, BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

interface Bottleneck {
  direction: string;
  step: string;
  blocked_count: number;
  total_amount: number;
  avg_overrun_days: number;
  severity: 'critical' | 'warning' | 'info';
}

interface CriticalDossier {
  reference: string;
  supplier: string;
  step: string;
  direction: string;
  amount: number;
  overrun_days: number;
  escalation_level: 'N1' | 'N2' | 'N3';
  recommended_action: string;
}

interface BudgetImpact {
  total_blocked_amount: number;
  opportunity_cost: number;
  blocked_by_step: Array<{ step: string; amount: number; count: number }>;
}

interface Recommendation {
  priority: 'urgent' | 'high' | 'medium';
  action: string;
  target_direction: string;
  expected_impact: string;
}

interface AnalysisResult {
  bottlenecks: Bottleneck[];
  critical_dossiers: CriticalDossier[];
  budget_impact: BudgetImpact;
  recommendations: Recommendation[];
  summary: string;
}

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
  return new Intl.NumberFormat('fr-FR').format(v);
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-destructive/10 border-destructive/30 text-destructive',
  warning: 'bg-[hsl(var(--secondary)/.1)] border-[hsl(var(--secondary)/.3)] text-[hsl(var(--secondary))]',
  info: 'bg-primary/10 border-primary/30 text-primary',
};

const PRIORITY_STYLES: Record<string, string> = {
  urgent: 'bg-destructive text-destructive-foreground',
  high: 'bg-[hsl(var(--secondary))] text-white',
  medium: 'bg-primary text-primary-foreground',
};

const ESCALATION_STYLES: Record<string, string> = {
  N1: 'bg-primary/20 text-primary',
  N2: 'bg-[hsl(var(--secondary)/.2)] text-[hsl(var(--secondary))]',
  N3: 'bg-destructive/20 text-destructive',
};

/* ── Chat component ── */
function CopilotChat({ pipelines }: { pipelines: any[] }) {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/p2p-copilot`;

  async function sendMessage() {
    if (!input.trim() || isStreaming) return;
    const userMsg = { role: 'user' as const, content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    let assistantSoFar = '';

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          action: 'chat',
          question: userMsg.content,
          pipelines: pipelines.slice(0, 30),
        }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => null);
        toast.error(errData?.error || 'Erreur de communication IA');
        setIsStreaming(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';

      const upsert = (chunk: string) => {
        assistantSoFar += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant') {
            return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
          }
          return [...prev, { role: 'assistant', content: assistantSoFar }];
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsert(content);
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }
    } catch (e) {
      toast.error('Erreur de connexion');
    } finally {
      setIsStreaming(false);
    }
  }

  const suggestions = [
    'Où en est le dossier le plus en retard ?',
    'Quel est l\'impact budgétaire des retards SF ?',
    'Quelles directions bloquent le plus ?',
  ];

  return (
    <Card className="flex flex-col h-[420px] dark:bg-card/80 dark:backdrop-blur-sm dark:border-border/50">
      <CardHeader className="pb-2 border-b">
        <CardTitle className="text-sm flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
          Chat P2P Contextuel
        </CardTitle>
      </CardHeader>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center space-y-3 pt-6">
            <Brain className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">Interrogez SUTA sur vos dossiers P2P</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {suggestions.map((s) => (
                <Button
                  key={s}
                  variant="outline"
                  size="sm"
                  className="text-xs rounded-full h-7"
                  onClick={() => { setInput(s); }}
                >
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn(
              'max-w-[85%] rounded-xl px-3 py-2 text-xs',
              m.role === 'user'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted/50 border text-foreground'
            )}>
              {m.role === 'assistant' ? (
                <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:text-xs [&_li]:text-xs [&_table]:text-xs">
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
              ) : (
                <p>{m.content}</p>
              )}
            </div>
          </div>
        ))}
        {isStreaming && messages[messages.length - 1]?.role !== 'assistant' && (
          <div className="flex justify-start">
            <div className="bg-muted/50 border rounded-xl px-3 py-2">
              <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>
      <div className="border-t p-3 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Ex: Où est bloqué BC-2024-045 ?"
          className="text-xs h-8"
          disabled={isStreaming}
        />
        <Button size="sm" className="h-8 w-8 p-0 shrink-0" onClick={sendMessage} disabled={isStreaming || !input.trim()}>
          {isStreaming ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
        </Button>
      </div>
    </Card>
  );
}

/* ── Main Copilot Tab ── */
export function P2PCopilotTab({ pipelines }: { pipelines: any[] }) {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function runAnalysis() {
    setLoading(true);
    setAnalysis(null);
    try {
      const { data, error } = await supabase.functions.invoke('p2p-copilot', {
        body: {
          action: 'analyze',
          pipelines: pipelines.map((p) => ({
            reference: p.reference,
            supplier_name: p.supplier_name,
            current_step: p.current_step,
            amount: p.amount,
            sla_compliance: p.sla_compliance,
            status: p.status,
            responsible_direction: p.responsible_direction,
            actual_days: p.actual_days,
            sla_targets: p.sla_targets,
            start_date: p.start_date,
          })),
        },
      });
      if (error) throw error;
      if (data?.result?.data) {
        setAnalysis(data.result.data as AnalysisResult);
      }
    } catch (e) {
      console.error('Analysis error:', e);
      toast.error('Erreur lors de l\'analyse IA');
    } finally {
      setLoading(false);
    }
  }

  // Auto-analyze on mount
  useEffect(() => {
    if (pipelines.length > 0 && !analysis && !loading) {
      runAnalysis();
    }
  }, [pipelines.length]);

  // Local stats for instant display
  const localStats = useMemo(() => {
    const delayed = pipelines.filter((p) => p.status === 'delayed');
    const totalBlocked = delayed.reduce((s, p) => s + (p.amount ?? 0), 0);
    const byDirection: Record<string, { count: number; amount: number }> = {};
    delayed.forEach((p) => {
      const dir = p.responsible_direction ?? 'N/A';
      if (!byDirection[dir]) byDirection[dir] = { count: 0, amount: 0 };
      byDirection[dir].count++;
      byDirection[dir].amount += p.amount ?? 0;
    });
    const dirSorted = Object.entries(byDirection)
      .sort(([, a], [, b]) => b.amount - a.amount)
      .slice(0, 5);
    return { delayedCount: delayed.length, totalBlocked, dirSorted, total: pipelines.length };
  }, [pipelines]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[hsl(var(--suta-purple)/.1)] flex items-center justify-center">
            <Brain className="h-5 w-5 text-[hsl(var(--suta-purple))]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Copilote IA P2P</h2>
            <p className="text-xs text-muted-foreground">
              Traçabilité en temps réel · Détection de goulots · Impact budgétaire
            </p>
          </div>
        </div>
        <Button
          size="sm"
          className="rounded-full text-xs bg-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple-dark))] text-white gap-1.5"
          onClick={runAnalysis}
          disabled={loading}
        >
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
          {loading ? 'Analyse en cours…' : 'Relancer l\'analyse IA'}
        </Button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="dark:bg-card/80 dark:backdrop-blur-sm dark:border-border/50 transition-shadow hover:shadow-md dark:hover:shadow-[var(--p2p-card-glow-purple)]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs"><BarChart3 className="h-4 w-4" />Pipeline total</div>
            <p className="mt-1 text-2xl font-bold text-foreground">{localStats.total}</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/30 dark:bg-destructive/5 dark:border-destructive/20 dark:backdrop-blur-sm transition-shadow hover:shadow-md dark:hover:shadow-[var(--p2p-card-glow-destructive)]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-destructive text-xs"><AlertTriangle className="h-4 w-4" />Dossiers en retard</div>
            <p className="mt-1 text-2xl font-bold text-destructive">{localStats.delayedCount}</p>
          </CardContent>
        </Card>
        <Card className="border-[hsl(var(--secondary)/.3)] dark:bg-[hsl(var(--secondary)/.05)] dark:border-[hsl(var(--secondary)/.2)] dark:backdrop-blur-sm transition-shadow hover:shadow-md dark:hover:shadow-[var(--p2p-card-glow-warning)]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-[hsl(var(--secondary))] text-xs"><DollarSign className="h-4 w-4" />Montant bloqué</div>
            <p className="mt-1 text-2xl font-bold text-[hsl(var(--secondary))]">{formatAmount(localStats.totalBlocked)} XOF</p>
          </CardContent>
        </Card>
        <Card className="dark:bg-card/80 dark:backdrop-blur-sm dark:border-border/50 transition-shadow hover:shadow-md dark:hover:shadow-[var(--p2p-card-glow-purple)]">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs"><Users className="h-4 w-4" />Directions impactées</div>
            <p className="mt-1 text-2xl font-bold text-foreground">{localStats.dirSorted.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Two-column layout: Analysis + Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Analysis results */}
        <div className="lg:col-span-2 space-y-4">
          {loading && !analysis && (
            <div className="space-y-3">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
            </div>
          )}

          {analysis && (
            <>
              {/* AI Summary */}
              <Card className="border-[hsl(var(--suta-purple)/.3)] dark:bg-[hsl(var(--suta-purple)/.08)] dark:border-[hsl(var(--suta-purple)/.2)] dark:shadow-[var(--p2p-card-glow-purple)]">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="h-5 w-5 text-[hsl(var(--suta-purple))] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-[hsl(var(--suta-purple))] uppercase tracking-wider mb-1">Diagnostic SUTA</p>
                      <p className="text-sm text-foreground">{analysis.summary}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Bottlenecks by direction */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-destructive" />
                    Goulots par Direction
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {analysis.bottlenecks.map((b, i) => (
                    <div key={i} className={cn('flex items-center justify-between rounded-lg border px-4 py-3', SEVERITY_STYLES[b.severity])}>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-xs">{b.step}</Badge>
                        <div>
                          <p className="text-sm font-semibold">{b.direction}</p>
                          <p className="text-xs opacity-80">{b.blocked_count} dossiers · +{b.avg_overrun_days}j dépassement moyen</p>
                        </div>
                      </div>
                      <span className="text-sm font-bold">{formatAmount(b.total_amount)} XOF</span>
                    </div>
                  ))}
                  {analysis.bottlenecks.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">Aucun goulot détecté 🎉</p>
                  )}
                </CardContent>
              </Card>

              {/* Budget impact */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-[hsl(var(--secondary))]" />
                    Impact Budgétaire des Retards
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="rounded-lg border bg-muted/30 p-3 text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">Total bloqué</p>
                      <p className="text-lg font-bold text-[hsl(var(--secondary))]">{formatAmount(analysis.budget_impact.total_blocked_amount)} XOF</p>
                    </div>
                    <div className="rounded-lg border bg-muted/30 p-3 text-center">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">Coût d'opportunité</p>
                      <p className="text-lg font-bold text-destructive">{formatAmount(analysis.budget_impact.opportunity_cost)} XOF</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {analysis.budget_impact.blocked_by_step.map((s, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{s.step}</Badge>
                          <span className="text-muted-foreground">{s.count} dossiers</span>
                        </div>
                        <span className="font-semibold text-foreground">{formatAmount(s.amount)} XOF</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Critical dossiers */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-destructive" />
                    Dossiers Critiques — Traçabilité Agent
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Réf</TableHead>
                          <TableHead className="text-xs">Fournisseur</TableHead>
                          <TableHead className="text-xs">Étape</TableHead>
                          <TableHead className="text-xs">Direction</TableHead>
                          <TableHead className="text-xs text-right">Montant</TableHead>
                          <TableHead className="text-xs text-right">Retard</TableHead>
                          <TableHead className="text-xs">Escal.</TableHead>
                          <TableHead className="text-xs">Action recommandée</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {analysis.critical_dossiers.slice(0, 10).map((d, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-mono text-xs">{d.reference}</TableCell>
                            <TableCell className="text-xs max-w-[120px] truncate">{d.supplier}</TableCell>
                            <TableCell><Badge variant="outline" className="text-xs">{d.step}</Badge></TableCell>
                            <TableCell className="text-xs">{d.direction}</TableCell>
                            <TableCell className="text-xs text-right">{formatAmount(d.amount)}</TableCell>
                            <TableCell className="text-xs text-right font-semibold text-destructive">+{d.overrun_days}j</TableCell>
                            <TableCell>
                              <Badge className={cn('text-xs', ESCALATION_STYLES[d.escalation_level])}>
                                {d.escalation_level}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs max-w-[200px]">{d.recommended_action}</TableCell>
                          </TableRow>
                        ))}
                        {analysis.critical_dossiers.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center text-muted-foreground py-6">
                              Aucun dossier critique 🎉
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ArrowUpRight className="h-4 w-4 text-primary" />
                    Actions de Déblocage Recommandées
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {analysis.recommendations.map((r, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg border px-4 py-3 hover:bg-muted/20 transition-colors">
                      <Badge className={cn('text-xs shrink-0 mt-0.5', PRIORITY_STYLES[r.priority])}>
                        {r.priority === 'urgent' ? '🔴' : r.priority === 'high' ? '🟡' : '🟢'} {r.priority}
                      </Badge>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{r.action}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">Direction : {r.target_direction}</span>
                          <span className="text-xs text-primary">→ {r.expected_impact}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}

          {!loading && !analysis && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 gap-3">
                <Brain className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Cliquez sur "Relancer l'analyse IA" pour démarrer</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column: Chat */}
        <div className="lg:col-span-1">
          <CopilotChat pipelines={pipelines} />
        </div>
      </div>
    </div>
  );
}
