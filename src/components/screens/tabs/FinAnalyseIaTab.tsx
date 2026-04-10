import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, TrendingUp, AlertTriangle, LineChart } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const ANALYSES = [
  { id: 'trends', label: 'Analyse tendances', icon: TrendingUp, prompt: 'Analyse les tendances budgétaires 2024-2026 de l\'ANSUT. Identifie les directions en croissance, stagnation ou baisse. Propose des recommandations basées sur les seuils documentés (Vert 50-100%, Orange 30-50%, Rouge <30%).' },
  { id: 'anomalies', label: 'Détection anomalies', icon: AlertTriangle, prompt: 'Détecte les anomalies et concentrations de risque dans la répartition budgétaire. Alerte si une direction dépasse 80% du budget total. Vérifie les écarts à ±10% et ±20%. Vérifie conformité ratios OHADA (Dons/CA ≤1%, Honoraires/CA ≤4%).' },
  { id: 'forecast', label: 'Prévision 2027', icon: LineChart, prompt: 'À partir des données budgétaires 2024-2026, génère une prévision 2027. Propose une répartition optimisée par direction. Applique les règles de croissance budgétaire et les seuils d\'exécution documentés.' },
];

export function FinAnalyseIaTab() {
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const { data: dirBudgets } = useQuery({
    queryKey: ['direction-budgets-ia'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('*')
        .order('year', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function runAnalysis(analysisId: string) {
    const analysis = ANALYSES.find(a => a.id === analysisId);
    if (!analysis || !dirBudgets) return;

    setActiveAnalysis(analysisId);
    setResponse('');
    setLoading(true);

    const budgetContext = dirBudgets.map(d =>
      `${d.direction} (${d.year}): Budget=${d.total_budget}, Investissements=${d.investments ?? 0}, Charges=${d.charges ?? 0}, Exécution=${d.execution_rate ?? 0}%`
    ).join('\n');

    try {
      const res = await supabase.functions.invoke('chat-suta', {
        body: {
          messages: [{ role: 'user', content: `${analysis.prompt}\n\nDonnées budgétaires:\n${budgetContext}` }],
          module: 'finance',
        },
      });

      if (res.error) throw res.error;

      const reader = res.data instanceof ReadableStream
        ? res.data.getReader()
        : null;

      if (!reader) {
        // Non-streaming response
        const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
        setResponse(text);
        setLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              accumulated += content;
              setResponse(accumulated);
            }
          } catch { /* skip */ }
        }
      }
    } catch (err) {
      setResponse('Erreur lors de l\'analyse. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ANALYSES.map(a => {
          const Icon = a.icon;
          return (
            <Card
              key={a.id}
              className={`cursor-pointer transition-all hover:shadow-md ${activeAnalysis === a.id ? 'ring-2 ring-primary' : ''}`}
              onClick={() => runAnalysis(a.id)}
            >
              <CardContent className="pt-6 flex flex-col items-center gap-3 text-center">
                <div className="rounded-full bg-primary/10 p-3">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <p className="text-sm font-medium text-foreground">{a.label}</p>
                <p className="text-xs text-muted-foreground">Cliquez pour lancer l'analyse</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {(loading || response) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Brain className="h-4 w-4 text-primary" />
              Résultat — {ANALYSES.find(a => a.id === activeAnalysis)?.label}
              {loading && <span className="ml-2 text-xs text-muted-foreground animate-pulse">Analyse en cours…</span>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading && !response ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{response}</ReactMarkdown>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
