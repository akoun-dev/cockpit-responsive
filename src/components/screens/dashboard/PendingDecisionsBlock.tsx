import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CheckCircle2, Clock, ArrowRight, ShieldCheck, Target, Sparkles,
  Zap, FileSignature, RefreshCw, Database, TrendingUp, AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { DecisionDetailDialog } from '@/components/screens/DecisionDetailDialog';
import { ImpactSimulationPanel } from './ImpactSimulationPanel';
import type { Tables } from '@/integrations/supabase/types';

type Decision = Tables<'pending_decisions'>;

/** Extract a contextual action label from the recommendation text */
function extractActionLabel(recommendation: string): string {
  const lower = recommendation.toLowerCase();
  if (lower.includes('relance')) return 'GÉNÉRER LES RELANCES';
  if (lower.includes('transfert') || lower.includes('transférer')) return 'TRANSFÉRER À LA DFC';
  if (lower.includes('bloquer') || lower.includes('suspension')) return 'BLOQUER LE PAIEMENT';
  if (lower.includes('prioris')) return 'EXÉCUTER PRIORISATION';
  if (lower.includes('arbitr')) return 'ARBITRER MAINTENANT';
  if (lower.includes('accélérer') || lower.includes('acceler')) return 'ACCÉLÉRER L\'EXÉCUTION';
  if (lower.includes('valider') || lower.includes('approuver')) return 'VALIDER LA DÉCISION';
  return 'APPLIQUER LA RECOMMANDATION';
}

/** Extract a mission title with estimated impact from problem/recommendation */
function extractMissionTitle(d: Decision): string {
  const rec = d.recommendation.toLowerCase();
  if (rec.includes('mds') || rec.includes('milliard')) {
    const match = d.recommendation.match(/(\d+[\.,]?\d*)\s*(mds?|milliard)/i);
    if (match) return `Optimisation Prioritaire : Libérer ${match[1]} Mds XOF`;
  }
  if (rec.includes('dossier')) {
    const match = d.recommendation.match(/(\d+)\s*dossier/i);
    if (match) return `Débloquer ${match[1]} dossiers critiques`;
  }
  return d.problem;
}

/** Detect AI source type */
function detectAiSource(d: Decision): { label: string; icon: React.ReactNode } {
  const sit = (d.situation + d.recommendation).toLowerCase();
  if (sit.includes('p2p') || sit.includes('fournisseur') || sit.includes('paiement'))
    return { label: 'Historique P2P', icon: <Database className="h-2.5 w-2.5" /> };
  if (sit.includes('budget') || sit.includes('finance'))
    return { label: 'Données financières', icon: <TrendingUp className="h-2.5 w-2.5" /> };
  if (sit.includes('risque'))
    return { label: 'Registre des risques', icon: <AlertTriangle className="h-2.5 w-2.5" /> };
  return { label: 'Règles métier ANSUT', icon: <ShieldCheck className="h-2.5 w-2.5" /> };
}

const priorityColors: Record<string, string> = {
  high: 'bg-destructive text-destructive-foreground',
  medium: 'bg-[hsl(var(--suta-purple))] text-white',
  low: 'bg-primary text-primary-foreground',
};

export function PendingDecisionsBlock() {
  const { user, setActiveScreen } = useAppStore();
  const queryClient = useQueryClient();
  const canAct = user && ['admin', 'pmo', 'dg'].includes(user.role);

  const [selectedDecision, setSelectedDecision] = useState<Decision | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['pending-decisions-summary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pending_decisions')
        .select('*')
        .in('status', ['pending', 'submitted'])
        .order('created_at', { ascending: false })
        .limit(3);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

  const { data: countData } = useQuery({
    queryKey: ['pending-decisions-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('pending_decisions')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'submitted']);
      if (error) throw error;
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['pending-decisions-summary'] });
    queryClient.invalidateQueries({ queryKey: ['pending-decisions-count'] });
  };

  async function quickAction(id: string, status: string, e: React.MouseEvent) {
    e.stopPropagation();
    const { error } = await supabase.from('pending_decisions').update({
      status,
      processed_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) { toast.error('Erreur'); return; }
    toast.success(status === 'approved' ? 'Mission validée' : status === 'rejected' ? 'Mission rejetée' : 'Mission reportée');
    invalidateAll();
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const total = countData ?? 0;

  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          Aucune mission en attente
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {data.map((d) => {
          const missionTitle = extractMissionTitle(d);
          const aiSource = detectAiSource(d);

          return (
            <React.Fragment key={d.id}>
            <div
              className="rounded-xl border bg-card overflow-hidden cursor-pointer hover:shadow-lg transition-all"
              onClick={() => { setSelectedDecision(d); setDialogOpen(true); }}
            >
              {/* Card header */}
              <div className="flex items-center justify-between px-5 py-3 border-b bg-muted/30">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Target className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
                  Mission Tactique SUTA
                </h3>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs rounded-full text-muted-foreground">
                    {aiSource.icon}
                    <span className="ml-1">Source : {aiSource.label}</span>
                  </Badge>
                  <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              {/* Mission title bar */}
              <div className="flex items-center gap-3 px-5 py-3 bg-[hsl(var(--suta-purple))]">
                <Sparkles className="h-5 w-5 text-white shrink-0" />
                <span className="text-sm font-bold text-white">
                  {missionTitle}
                </span>
              </div>

              {/* Structured body */}
              <div className="p-5 space-y-4">
                {/* Section 1: ANALYSE */}
                <div>
                  <h4 className="text-xs font-bold text-[hsl(var(--suta-purple))] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3" />
                    1. Analyse SUTA
                  </h4>
                  <p className="text-sm text-foreground">{d.situation}</p>
                </div>

                {/* Section 2: RECOMMANDATION ACTIONNABLE */}
                <div className="rounded-lg border border-[hsl(var(--suta-purple)/.2)] bg-[hsl(var(--suta-purple)/.05)] p-3">
                  <h4 className="text-xs font-bold text-[hsl(var(--suta-purple))] uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Zap className="h-3 w-3" />
                    2. Action Immédiate Recommandée
                  </h4>
                  <p className="text-sm text-foreground font-medium">{d.recommendation}</p>
                </div>

                {/* Impact indicators */}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="text-xs rounded-full border-primary/30 text-primary">
                    {d.strategic_axis}
                  </Badge>
                  <Badge className={cn('text-xs rounded-full', priorityColors[d.priority ?? 'medium'])}>
                    {d.priority === 'high' ? '🔴 Urgente' : d.priority === 'low' ? '🟢 Basse' : '🟡 Moyenne'}
                  </Badge>
                  {d.data_quality && (
                    <Badge variant="outline" className="text-xs rounded-full border-primary/30 text-primary">
                      <ShieldCheck className="h-2.5 w-2.5 mr-1" />
                      Fiabilité : {d.data_quality}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs rounded-full">
                    <Clock className="h-2.5 w-2.5 mr-1" />
                    Échéance : {d.deadline}
                  </Badge>
                </div>

                {/* Section 3: BOUTONS D'ACTION CONTEXTUELS */}
                {canAct && (
                  <div className="pt-2 border-t border-border">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      3. Actions Directes
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        className="rounded-full text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
                        onClick={(e) => quickAction(d.id, 'approved', e)}
                      >
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        {extractActionLabel(d.recommendation)}
                      </Button>
                      <Button
                        size="sm"
                        className="rounded-full text-xs bg-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple-dark))] text-white"
                        onClick={(e) => { e.stopPropagation(); setSimulatingId(simulatingId === d.id ? null : d.id); }}
                      >
                        <Zap className="h-3 w-3 mr-1" />
                        SIMULER L'IMPACT
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full text-xs"
                        onClick={(e) => quickAction(d.id, 'reported', e)}
                      >
                        <FileSignature className="h-3 w-3 mr-1" />
                        DÉLÉGUER SIGNATURE
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {simulatingId === d.id && (
              <ImpactSimulationPanel
                decision={d}
                allDecisions={data}
                onApply={(id, e) => quickAction(id, 'approved', e)}
                onClose={() => setSimulatingId(null)}
              />
            )}
          </React.Fragment>
          );
        })}

        {total > data.length && (
          <Button
            variant="link"
            size="sm"
            className="w-full text-xs text-muted-foreground"
            onClick={() => setActiveScreen('historique_decisions')}
          >
            Voir les {total} missions <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
        )}
      </div>

      <DecisionDetailDialog
        decision={selectedDecision}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onStatusChange={invalidateAll}
      />
    </>
  );
}
