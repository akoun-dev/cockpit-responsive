import { ChevronRight, Sparkles, Building2, ChevronDown, Zap, Shield, TrendingUp, Award } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';
import { JuryDashboardPanel } from './JuryDashboardPanel';

interface QuickLink {
  label: string;
  subtitle?: string;
  screen: ScreenId;
  icon?: React.ReactNode;
  borderColor: string;
}

const COMMAND_CENTER: QuickLink[] = [
  {
    label: 'Vue Opérationnelle',
    subtitle: 'Décision, Pilotage, Analyse',
    screen: 'operationnel',
    icon: <TrendingUp className="h-4 w-4 text-[hsl(var(--suta-purple))]" />,
    borderColor: 'border-l-[hsl(var(--suta-purple))]',
  },
  {
    label: 'Engagements & Paiements',
    subtitle: 'Suivi P2P en temps réel',
    screen: 'processus_p2p',
    icon: <Zap className="h-4 w-4 text-primary" />,
    borderColor: 'border-l-primary',
  },
  {
    label: 'Résumé Exécutif',
    subtitle: 'Indicateurs stratégiques',
    screen: 'synthese_dg',
    icon: <Shield className="h-4 w-4 text-[hsl(var(--secondary))]" />,
    borderColor: 'border-l-[hsl(var(--secondary))]',
  },
];

const GOV_ITEMS: QuickLink[] = [
  { label: 'Gouvernance Opérationnelle', screen: 'gouvernance', borderColor: '' },
  { label: 'Ressources Humaines', screen: 'rh', borderColor: '' },
  { label: 'Appétence au Risque', screen: 'risque', borderColor: '' },
  { label: 'Plan de Travail Annuel', screen: 'pta', borderColor: '' },
  { label: 'Finance', screen: 'finance', borderColor: '' },
];

export function AccueilRightPanel() {
  const { setActiveScreen } = useAppStore();
  const [govOpen, setGovOpen] = useState(false);
  const [juryOpen, setJuryOpen] = useState(false);

  if (juryOpen) {
    return <JuryDashboardPanel onClose={() => setJuryOpen(false)} />;
  }

  return (
    <div className="space-y-5">
      {/* Dossier Jury */}
      <button
        onClick={() => setJuryOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-l-[3px] border-l-primary bg-primary/5 p-4 text-left transition-all hover:shadow-md group"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
          <Award className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Dossier Jury</p>
          <p className="text-xs text-muted-foreground">Métriques classées par priorité d'impact</p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto shrink-0" />
      </button>

      {/* Copilot IA disponible */}
      <button
        onClick={() => setActiveScreen('ia_suta')}
        className="flex w-full items-center gap-3 rounded-xl border bg-card p-4 text-left transition-all hover:shadow-md group"
        style={{
          borderImage: 'linear-gradient(135deg, hsl(var(--primary)/.3), hsl(var(--suta-purple)/.3)) 1',
        }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--suta-purple)/.12)] group-hover:bg-[hsl(var(--suta-purple)/.2)] transition-colors">
          <Sparkles className="h-5 w-5 text-[hsl(var(--suta-purple))]" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Interroger SUTA</p>
          <p className="text-xs text-muted-foreground">Posez vos questions sur les données</p>
        </div>
      </button>

      {/* Centre de Commande */}
      <div className="space-y-2">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Sparkles className="h-3 w-3" /> Centre de Commande
        </h3>
        {COMMAND_CENTER.map((item) => (
          <button
            key={item.screen + '-cmd'}
            onClick={() => setActiveScreen(item.screen)}
            className={cn(
              'flex w-full items-center justify-between rounded-lg border border-l-[3px] bg-card px-3 py-3 text-left transition-all hover:shadow-md hover:-translate-y-0.5',
              item.borderColor,
            )}
          >
            <div className="flex items-center gap-3">
              {item.icon}
              <div>
                <p className="text-sm font-semibold text-foreground">{item.label}</p>
                {item.subtitle && <p className="text-xs text-muted-foreground">{item.subtitle}</p>}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>

      {/* Gouvernance collapsible */}
      <div className="space-y-2">
        <button
          onClick={() => setGovOpen(!govOpen)}
          className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Building2 className="h-3 w-3" /> Modules
          </span>
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', govOpen && 'rotate-180')} />
        </button>
        {govOpen && (
          <div className="space-y-1.5">
            {GOV_ITEMS.map((item) => (
              <button
                key={item.screen}
                onClick={() => setActiveScreen(item.screen)}
                className="flex w-full items-center justify-between rounded-lg border bg-card px-3 py-2 text-sm text-foreground transition-all hover:shadow-sm hover:bg-muted/50"
              >
                <span>{item.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
