import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Send, User, GitCompareArrows, Loader2, CheckCircle, XCircle, Star, ArrowRight, Bot, Plus } from 'lucide-react';
import sutaAvatar from '@/assets/suta-avatar.png';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import { supabase } from '@/integrations/supabase/client';
import { useDashboardStats } from '@/hooks/useDashboardStats';

type Msg = { role: 'user' | 'assistant'; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-suta`;
const HISTORY_KEY = 'suta-chat-history';

type ScenarioResult = {
  pros: string[];
  cons: string[];
  impact: string;
  score: number;
};
type ComparisonData = {
  scenarioA: ScenarioResult;
  scenarioB: ScenarioResult;
  recommendation: string;
};

function ScoreBar({ score, label }: { score: number; label: string }) {
  const pct = (score / 10) * 100;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-muted-foreground w-20">{label}</span>
      <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-bold text-foreground w-10 text-right">{score}/10</span>
    </div>
  );
}

function ScenarioCard({ data, label, color }: { data: ScenarioResult; label: string; color: 'primary' | 'secondary' }) {
  return (
    <Card className="flex-1">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <div className={`h-3 w-3 rounded-full ${color === 'primary' ? 'bg-primary' : 'bg-secondary'}`} />
          {label}
        </CardTitle>
        <ScoreBar score={data.score} label="Score" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-1">
            <CheckCircle className="h-3.5 w-3.5 text-ansut-success" /> Avantages
          </h4>
          <ul className="space-y-1">
            {data.pros.map((p, i) => (
              <li key={i} className="text-sm text-foreground flex items-start gap-2">
                <span className="text-ansut-success mt-0.5">•</span>{p}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5 text-destructive" /> Inconvénients
          </h4>
          <ul className="space-y-1">
            {data.cons.map((c, i) => (
              <li key={i} className="text-sm text-foreground flex items-start gap-2">
                <span className="text-destructive mt-0.5">•</span>{c}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-secondary" /> Impact
          </h4>
          <p className="text-sm text-muted-foreground">{data.impact}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ScenarioComparison() {
  const [topic, setTopic] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonData | null>(null);

  const canSubmit = topic.trim() && optionA.trim() && optionB.trim() && !loading;

  const compare = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('scenario-comparison', {
        body: { topic: topic.trim(), optionA: optionA.trim(), optionB: optionB.trim() },
      });
      if (error) throw error;
      const comparison = data?.result?.data;
      if (!comparison?.scenarioA || !comparison?.scenarioB) throw new Error('Réponse invalide');
      setResult(comparison);
    } catch {
      toast.error('Impossible de générer la comparaison.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <GitCompareArrows className="h-5 w-5 text-primary" />
            Comparaison de scénarios A/B
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Décrivez le sujet de décision et les deux options à comparer. L'IA analysera chaque scénario.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Sujet de décision</label>
            <Input placeholder="Ex: Choix de la plateforme Cloud pour l'hébergement des services ANSUT" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={loading} maxLength={300} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                <Badge variant="outline" className="mr-1.5 border-primary text-primary">A</Badge>Option A
              </label>
              <Textarea placeholder="Décrivez la première option…" value={optionA} onChange={(e) => setOptionA(e.target.value)} disabled={loading} rows={3} maxLength={500} />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                <Badge variant="outline" className="border-secondary text-secondary mr-1.5">B</Badge>Option B
              </label>
              <Textarea placeholder="Décrivez la deuxième option…" value={optionB} onChange={(e) => setOptionB(e.target.value)} disabled={loading} rows={3} maxLength={500} />
            </div>
          </div>
          <Button onClick={compare} disabled={!canSubmit} className="w-full sm:w-auto">
            {loading ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Analyse en cours…</>) : (<><GitCompareArrows className="h-4 w-4 mr-2" />Comparer les scénarios</>)}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4 animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col md:flex-row gap-4">
            <ScenarioCard data={result.scenarioA} label={`Option A — ${optionA.slice(0, 40)}${optionA.length > 40 ? '…' : ''}`} color="primary" />
            <ScenarioCard data={result.scenarioB} label={`Option B — ${optionB.slice(0, 40)}${optionB.length > 40 ? '…' : ''}`} color="secondary" />
          </div>
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
                <ArrowRight className="h-4 w-4 text-primary" />Recommandation IA
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{result.recommendation}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

/** Fetch critical KPIs from the database and format as context string */
async function fetchKpiContext(): Promise<string> {
  try {
    const { data: criticalKpis } = await supabase
      .from('kpi_values')
      .select('kpi_code, kpi_label, value_num, target_num, unit, status, screen, period_year')
      .in('status', ['red', 'orange'])
      .order('updated_at', { ascending: false })
      .limit(20);

    const { data: pendingDecisions } = await supabase
      .from('pending_decisions')
      .select('problem, priority, status, deadline')
      .eq('status', 'pending')
      .limit(5);

    let context = '';

    if (criticalKpis?.length) {
      context += '\n\n## Données KPI actuelles (critiques/alertes)\n';
      context += criticalKpis.map(k =>
        `- ${k.kpi_label} (${k.kpi_code}): ${k.value_num ?? 'N/A'} ${k.unit} — Cible: ${k.target_num ?? 'N/A'} — Statut: ${k.status} — Module: ${k.screen}`
      ).join('\n');
    }

    if (pendingDecisions?.length) {
      context += '\n\n## Décisions en attente\n';
      context += pendingDecisions.map(d =>
        `- [${d.priority}] ${d.problem} — Échéance: ${d.deadline}`
      ).join('\n');
    }

    return context;
  } catch {
    return '';
  }
}

export function IaSutaScreen() {
  const { sutaContext } = useDashboardStats();
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persist messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const newConversation = useCallback(() => {
    setMessages([]);
    localStorage.removeItem(HISTORY_KEY);
  }, []);

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    // Merge sutaContext (budget, projets, risques) with detailed KPI alerts
    const kpiAlerts = await fetchKpiContext();
    const fullContext = [sutaContext, kpiAlerts].filter(Boolean).join('\n\n');
    let enrichedContent = text;
    if (fullContext) {
      enrichedContent = `${text}\n\n[CONTEXTE DONNÉES TEMPS RÉEL — INJECTÉ AUTOMATIQUEMENT DEPUIS BDD]\n${fullContext}`;
    }

    const userMsg: Msg = { role: 'user', content: text };
    const msgForApi: Msg = { role: 'user', content: enrichedContent };
    const allMessagesDisplay = [...messages, userMsg];
    const allMessagesApi = [...messages, msgForApi];
    setMessages(allMessagesDisplay);
    setInput('');
    setIsLoading(true);

    let assistantSoFar = '';

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: allMessagesApi, module: 'accueil' }),
      });

      if (resp.status === 429) { toast.error('Trop de requêtes, réessayez dans un instant.'); setIsLoading(false); return; }
      if (resp.status === 402) { toast.error('Crédits insuffisants.'); setIsLoading(false); return; }
      if (!resp.ok || !resp.body) throw new Error('Erreur de connexion');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantSoFar += content;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === 'assistant') {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
                }
                return [...prev, { role: 'assistant', content: assistantSoFar }];
              });
            }
          } catch {
            buffer = line + '\n' + buffer;
            break;
          }
        }
      }
    } catch {
      toast.error("Impossible de contacter l'assistant.");
    } finally {
      setIsLoading(false);
    }
  };

  const SUGGESTIONS = [
    'Quel est le taux d\'exécution budgétaire actuel ?',
    'Quels sont les risques critiques ?',
    'Résume l\'état des projets en retard',
    'Analyse la performance RH ce trimestre',
    'Quelles décisions sont en attente ?',
    'Compare le budget réel vs prévisionnel',
  ];

  const handleSuggestion = (text: string) => {
    setInput(text);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Assistant IA SUTA</h1>
          <p className="text-sm text-muted-foreground">Posez vos questions ou comparez des scénarios de décision.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={newConversation}>
            <Plus className="h-4 w-4 mr-1.5" />
            Nouvelle conversation
          </Button>
        </div>
      </div>

      <Tabs defaultValue="chat" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-fit">
          <TabsTrigger value="chat" className="gap-1.5"><img src={sutaAvatar} alt="SUTA" className="h-4 w-4 rounded-full" /> Chat</TabsTrigger>
          <TabsTrigger value="compare" className="gap-1.5"><GitCompareArrows className="h-4 w-4" /> Comparaison A/B</TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="flex-1 flex flex-col overflow-hidden mt-3">
          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardContent className="flex-1 flex flex-col p-0">
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                    <img src={sutaAvatar} alt="SUTA" className="h-12 w-12 mb-3 rounded-full" />
                    <p className="text-sm">Bonjour ! Je suis l'assistant IA SUTA.</p>
                    <p className="text-xs mt-1 mb-4">Posez-moi des questions sur les KPIs, la performance, les projets…</p>
                    <div className="flex flex-wrap gap-2 justify-center max-w-lg">
                      {SUGGESTIONS.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestion(s)}
                          className="text-xs px-3 py-1.5 rounded-full border border-border bg-background hover:bg-muted hover:border-primary/30 transition-colors text-foreground"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {m.role === 'assistant' && (
                      <img src={sutaAvatar} alt="SUTA" className="h-7 w-7 rounded-full shrink-0" />
                    )}
                    <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground whitespace-pre-wrap' : 'bg-muted'}`}>
                      {m.role === 'assistant' ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          <ReactMarkdown>{m.content}</ReactMarkdown>
                        </div>
                      ) : m.content}
                    </div>
                    {m.role === 'user' && (
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
                  <div className="flex gap-3">
                    <img src={sutaAvatar} alt="SUTA" className="h-7 w-7 rounded-full animate-pulse" />
                    <div className="bg-muted rounded-lg px-3 py-2 text-sm text-muted-foreground">Réflexion…</div>
                  </div>
                )}
              </div>

              <div className="border-t p-3 flex gap-2">
                <Input placeholder="Posez votre question…" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()} disabled={isLoading} />
                <Button size="sm" onClick={send} disabled={isLoading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compare" className="flex-1 overflow-y-auto mt-3">
          <ScenarioComparison />
        </TabsContent>
      </Tabs>
    </div>
  );
}
