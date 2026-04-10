import { useState, useEffect, useCallback, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAppStore } from '@/stores/useAppStore';
import { Bot, AlertTriangle, Target, ArrowRight, Sparkles, X } from 'lucide-react';
import type { ScreenId } from '@/types';

interface InsightAlert {
  text: string;
  severity: 'critical' | 'warning' | 'info';
}

interface InsightAction {
  label: string;
  screenId?: ScreenId;
  onClick?: () => void;
  variant?: 'primary' | 'outline';
}

export interface ModuleInsightPanelProps {
  moduleLabel: string;
  moduleQuestion: string;
  score: number;
  scoreLabel?: string;
  alerts: InsightAlert[];
  recommendations: string[];
  actions: InsightAction[];
  /** Extra content below recommendations */
  children?: ReactNode;
  /** AI prompt context for streaming insight */
  aiContext?: string;
}

function scoreColor(s: number) {
  if (s >= 70) return 'text-emerald-500';
  if (s >= 40) return 'text-amber-500';
  return 'text-red-500';
}

function scoreBarColor(s: number) {
  if (s >= 70) return 'bg-emerald-500';
  if (s >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-suta`;

export function ModuleInsightPanel({
  moduleLabel,
  moduleQuestion,
  score,
  scoreLabel,
  alerts,
  recommendations,
  actions,
  children,
  aiContext,
}: ModuleInsightPanelProps) {
  const { setActiveScreen } = useAppStore();
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showPanel, setShowPanel] = useState(true);

  const fetchInsight = useCallback(async () => {
    if (!aiContext || aiInsight || aiLoading) return;
    setAiLoading(true);
    try {
      const prompt = `En tant que SUTA, copilote IA de l'ANSUT, donne une analyse concise (3 phrases max) pour le module "${moduleLabel}". Contexte : ${aiContext}. Termine par une recommandation actionnable.`;
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [{ role: 'user', content: prompt }] }),
      });
      if (!resp.ok || !resp.body) throw new Error('Failed');
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let result = '';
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
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) { result += content; setAiInsight(result); }
          } catch { break; }
        }
      }
    } catch {
      setAiInsight('Analyse indisponible.');
    } finally {
      setAiLoading(false);
    }
  }, [aiContext, aiInsight, aiLoading, moduleLabel]);

  useEffect(() => {
    if (aiContext && !aiInsight && !aiLoading) fetchInsight();
  }, [aiContext, fetchInsight, aiInsight, aiLoading]);

  if (!showPanel) return null;

  return (
    <Card className="border-l-4 border-l-primary bg-card/80 backdrop-blur p-0 overflow-hidden h-fit sticky top-4">
      {/* Header */}
      <div className="px-4 py-3 bg-primary/5 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-foreground">SUTA · {moduleLabel}</span>
        </div>
        <button onClick={() => setShowPanel(false)} className="text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Question DG */}
        <p className="text-xs font-medium text-muted-foreground italic">
          « {moduleQuestion} »
        </p>

        {/* Score */}
        <div className="text-center">
          <p className={`text-3xl font-black ${scoreColor(score)}`}>{Math.round(score)}%</p>
          {scoreLabel && <p className="text-xs text-muted-foreground mt-0.5">{scoreLabel}</p>}
          <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${scoreBarColor(score)}`} style={{ width: `${Math.min(score, 100)}%` }} />
          </div>
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-1.5">
            {alerts.map((a, i) => (
              <div key={i} className={`flex items-start gap-2 text-xs px-2.5 py-2 rounded-lg ${
                a.severity === 'critical' ? 'bg-destructive/10 text-destructive' :
                a.severity === 'warning' ? 'bg-amber-500/8 text-amber-600' :
                'bg-blue-500/10 text-blue-600'
              }`}>
                <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                <span>{a.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* AI Insight */}
        {(aiInsight || aiLoading) && (
          <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Sparkles className="h-3 w-3 text-primary" />
              <span className="font-semibold text-foreground text-xs uppercase tracking-wider">Micro-insight</span>
            </div>
            {aiLoading && !aiInsight ? (
              <p className="animate-pulse">Analyse en cours…</p>
            ) : (
              <div className="prose prose-xs dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                <ReactMarkdown>{aiInsight}</ReactMarkdown>
              </div>
            )}
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
              <Target className="h-3 w-3" /> Recommandations
            </p>
            <ul className="space-y-1.5">
              {recommendations.map((r, i) => (
                <li key={i} className="text-xs text-muted-foreground pl-3 border-l-2 border-primary/30">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        {actions.length > 0 && (
          <div className="space-y-2 pt-1">
            {actions.map((a, i) => (
              <Button
                key={i}
                size="sm"
                variant={a.variant === 'primary' ? 'default' : 'outline'}
                className="w-full text-xs"
                onClick={() => {
                  if (a.onClick) a.onClick();
                  else if (a.screenId) setActiveScreen(a.screenId);
                }}
              >
                {a.label}
                <ArrowRight className="ml-auto h-3 w-3" />
              </Button>
            ))}
          </div>
        )}

        {children}
      </div>
    </Card>
  );
}
