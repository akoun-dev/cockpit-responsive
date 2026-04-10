import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CheckCircle2, Clock, XCircle, AlertTriangle, Send, Trash2, FileEdit, ArrowUpCircle, Sparkles, Loader2, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { ImpactSimulationPanel } from './dashboard/ImpactSimulationPanel';
import type { Tables } from '@/integrations/supabase/types';

type Decision = Tables<'pending_decisions'>;

interface Comment {
  id: string;
  decision_id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Brouillon', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300', icon: <FileEdit className="h-4 w-4" /> },
  submitted: { label: 'Soumis', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300', icon: <ArrowUpCircle className="h-4 w-4" /> },
  pending: { label: 'En attente', color: 'bg-muted text-muted-foreground', icon: <AlertTriangle className="h-4 w-4" /> },
  approved: { label: 'Approuvé', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300', icon: <CheckCircle2 className="h-4 w-4" /> },
  reported: { label: 'Reporté', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300', icon: <Clock className="h-4 w-4" /> },
  rejected: { label: 'Rejeté', color: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300', icon: <XCircle className="h-4 w-4" /> },
};

/** Workflow steps shown as a horizontal progress bar */
const WORKFLOW_STEPS = ['draft', 'submitted', 'approved'] as const;
const STEP_LABELS: Record<string, string> = { draft: 'Brouillon', submitted: 'Soumis', approved: 'Décision finale' };

function WorkflowStepper({ currentStatus }: { currentStatus: string }) {
  const stepIndex = (() => {
    if (currentStatus === 'draft') return 0;
    if (currentStatus === 'submitted' || currentStatus === 'pending') return 1;
    return 2; // approved, rejected, reported
  })();

  return (
    <div className="flex items-center gap-1 w-full">
      {WORKFLOW_STEPS.map((step, i) => {
        const isActive = i <= stepIndex;
        const isCurrent = i === stepIndex;
        return (
          <div key={step} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className={`h-2 w-full rounded-full transition-colors ${isActive ? 'bg-primary' : 'bg-muted'} ${isCurrent ? 'ring-2 ring-primary/30' : ''}`} />
              <span className={`text-xs mt-1 ${isActive ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                {STEP_LABELS[step]}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface Props {
  decision: Decision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: () => void;
}

export function DecisionDetailDialog({ decision, open, onOpenChange, onStatusChange }: Props) {
  const { user } = useAppStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [processingNotes, setProcessingNotes] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const canAct = user && ['admin', 'pmo', 'dg'].includes(user.role);

  useEffect(() => {
    if (decision && open) {
      fetchComments();
      setProcessingNotes(decision.processing_notes ?? '');
      setAiAnalysis(null);
      setShowSimulation(false);
    }
  }, [decision?.id, open]);

  async function fetchAiAnalysis() {
    if (!decision || aiLoading) return;
    setAiLoading(true);
    try {
      const { data } = await supabase.functions.invoke('module-analysis', {
        body: {
          module: 'decision_detail',
          data: {
            problem: decision.problem,
            situation: decision.situation,
            recommendation: decision.recommendation,
            impact_budget: decision.impact_budget,
            impact_delay: decision.impact_delay,
            strategic_axis: decision.strategic_axis,
          },
        },
      });
      const raw = data?.result?.data ?? data?.result;
      setAiAnalysis(raw?.recommendation ?? raw?.recommandation ?? 'Analyse en cours de calibration.');
    } catch {
      setAiAnalysis('Impossible de générer l\'analyse pour le moment.');
    }
    setAiLoading(false);
  }

  async function fetchComments() {
    if (!decision) return;
    const { data } = await supabase
      .from('decision_comments')
      .select('*')
      .eq('decision_id', decision.id)
      .order('created_at', { ascending: true });
    if (data) setComments(data as Comment[]);
  }

  async function addComment() {
    if (!decision || !newComment.trim() || !user) return;
    setSubmitting(true);
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (!userId) { toast.error('Non authentifié'); setSubmitting(false); return; }

    const { error } = await supabase.from('decision_comments').insert({
      decision_id: decision.id,
      user_id: userId,
      author_name: user.fullName,
      content: newComment.trim(),
    });
    if (error) toast.error('Erreur ajout commentaire');
    else { setNewComment(''); fetchComments(); }
    setSubmitting(false);
  }

  async function deleteComment(id: string) {
    await supabase.from('decision_comments').delete().eq('id', id);
    fetchComments();
  }

  async function updateStatus(status: string) {
    if (!decision) return;
    const updatePayload: Record<string, unknown> = {
      status,
      processing_notes: processingNotes || null,
    };
    if (['approved', 'rejected', 'reported'].includes(status)) {
      updatePayload.processed_at = new Date().toISOString();
    }
    const { error } = await supabase.from('pending_decisions').update(updatePayload).eq('id', decision.id);
    if (error) toast.error('Erreur mise à jour');
    else {
      toast.success(`Décision ${STATUS_CONFIG[status]?.label?.toLowerCase() ?? status}`);
      onStatusChange();
      onOpenChange(false);
    }
  }

  if (!decision) return null;
  const status = decision.status ?? 'pending';
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            Détail de la décision
            <Badge className={`${cfg.color} ml-2 gap-1`}>{cfg.icon}{cfg.label}</Badge>
          </DialogTitle>
          <DialogDescription>Créée le {format(new Date(decision.created_at), 'dd MMM yyyy', { locale: fr })}</DialogDescription>
        </DialogHeader>

        {/* Workflow stepper */}
        <WorkflowStepper currentStatus={status} />

        <div className="space-y-4 mt-2">
          <Section title="Situation" content={decision.situation} />
          <Section title="Problème" content={decision.problem} />
          <Section title="Recommandation" content={decision.recommendation} />

          <Separator />

          <h4 className="text-sm font-semibold text-foreground">Impacts</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <ImpactCard label="Délai" value={decision.impact_delay} />
            <ImpactCard label="Budget" value={decision.impact_budget} />
            <ImpactCard label="Objectifs" value={decision.impact_objectives} />
          </div>

          <Section title="Risques résiduels" content={decision.residual_risks} />
          <Section title="Prochaine revue" content={decision.next_review} />
          {decision.processing_notes && status !== 'draft' && status !== 'submitted' && (
            <Section title="Notes de traitement" content={decision.processing_notes} />
          )}

          <Separator />

          {/* AI Analysis Panel */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
                Analyse SUTA
              </h4>
              <div className="flex gap-2">
                {!aiAnalysis && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-xs border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))]"
                    onClick={fetchAiAnalysis}
                    disabled={aiLoading}
                  >
                    {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    Analyser
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs"
                  onClick={() => setShowSimulation(!showSimulation)}
                >
                  <TrendingUp className="h-3 w-3" />
                  {showSimulation ? 'Masquer' : "Simuler l'impact"}
                </Button>
              </div>
            </div>
            {aiAnalysis && (
              <div className="rounded-lg border border-[hsl(var(--suta-purple)/.2)] bg-[hsl(var(--suta-purple)/.05)] p-3">
                <p className="text-sm text-foreground">{aiAnalysis}</p>
              </div>
            )}
            {showSimulation && (
              <ImpactSimulationPanel
                decision={decision}
                allDecisions={[decision]}
                onApply={() => {}}
                onClose={() => setShowSimulation(false)}
              />
            )}
          </div>

          {/* Workflow actions */}
          {canAct && (
            <div className="space-y-3">
              {/* Draft → Submitted */}
              {status === 'draft' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => updateStatus('submitted')} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <ArrowUpCircle className="h-4 w-4 mr-1" /> Soumettre pour approbation
                  </Button>
                </div>
              )}

              {/* Submitted/Pending → Approved/Reported/Rejected */}
              {(status === 'submitted' || status === 'pending') && (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Notes de traitement (optionnel)</label>
                    <Textarea
                      value={processingNotes}
                      onChange={(e) => setProcessingNotes(e.target.value)}
                      placeholder="Justification de la décision…"
                      className="mt-1 min-h-[50px]"
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" onClick={() => updateStatus('approved')} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      <CheckCircle2 className="h-4 w-4 mr-1" /> Approuver
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => updateStatus('reported')}>
                      <Clock className="h-4 w-4 mr-1" /> Reporter
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => updateStatus('rejected')}>
                      <XCircle className="h-4 w-4 mr-1" /> Rejeter
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => updateStatus('draft')}>
                      <FileEdit className="h-4 w-4 mr-1" /> Retourner en brouillon
                    </Button>
                  </div>
                </>
              )}

              {/* Approved/Rejected/Reported → can reopen */}
              {['approved', 'rejected', 'reported'].includes(status) && (
                <Button size="sm" variant="outline" onClick={() => updateStatus('submitted')}>
                  <ArrowUpCircle className="h-4 w-4 mr-1" /> Ré-ouvrir (soumettre à nouveau)
                </Button>
              )}
            </div>
          )}

          <Separator />

          {/* Comments */}
          <h4 className="text-sm font-semibold text-foreground">Commentaires ({comments.length})</h4>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {comments.map((c) => (
              <div key={c.id} className="rounded-lg border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">{c.author_name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{format(new Date(c.created_at), 'dd/MM/yy HH:mm')}</span>
                    {user && (user.role === 'admin' || user.role === 'pmo') && (
                      <button onClick={() => deleteComment(c.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-sm text-foreground/80">{c.content}</p>
              </div>
            ))}
            {comments.length === 0 && <p className="text-xs text-muted-foreground">Aucun commentaire</p>}
          </div>

          {/* Add comment */}
          <div className="flex gap-2">
            <Textarea
              placeholder="Ajouter un commentaire..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-h-[60px]"
            />
            <Button size="icon" onClick={addComment} disabled={submitting || !newComment.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-foreground mb-1">{title}</h4>
      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{content}</p>
    </div>
  );
}

function ImpactCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground mt-1">{value}</p>
    </div>
  );
}
