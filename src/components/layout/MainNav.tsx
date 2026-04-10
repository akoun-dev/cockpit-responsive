import { useState } from 'react';
import type { ScreenId } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Home, Building2, BarChart3, MonitorDot, Users, ShieldAlert,
  ClipboardList, MoreHorizontal, Bot, FolderKanban, Workflow,
  ClipboardCheck, Settings, SlidersHorizontal, Network,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';

/* ── 7 onglets CDC obligatoires ──────────────────────────────── */
const CDC_TABS: { id: ScreenId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'accueil',       label: 'Accueil',        shortLabel: 'Accueil',  icon: Home },
  { id: 'gouvernance',   label: 'Gouvernance',    shortLabel: 'Gouv.',    icon: Building2 },
  { id: 'finance',       label: 'Finance',        shortLabel: 'Finance',  icon: BarChart3 },
  { id: 'operationnel',  label: 'Opérationnel',   shortLabel: 'Ops',      icon: MonitorDot },
  { id: 'rh',            label: 'Ressources Humaines', shortLabel: 'RH',  icon: Users },
  { id: 'risque',        label: 'Risques',         shortLabel: 'Risques', icon: ShieldAlert },
  { id: 'pta',           label: 'PTA',             shortLabel: 'PTA',     icon: ClipboardList },
];

/* ── Extras ──────────────────────────────────────────────────── */
const EXTRA_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'ia_suta',               label: 'IA Copilote SUTA',    icon: Bot },
  { id: 'projets',               label: 'Projets',             icon: FolderKanban },
  { id: 'processus_p2p',         label: 'P2P Cockpit',         icon: Workflow },
  { id: 'historique_decisions',   label: 'Décisions',           icon: ClipboardCheck },
  { id: 'reseau_national',       label: 'Réseau National',     icon: Network },
  { id: 'parametres',            label: 'Paramètres',          icon: SlidersHorizontal },
  { id: 'admin',                 label: 'Administration',      icon: Settings },
];

/* ── Composant ───────────────────────────────────────────────── */

export function MainNav() {
  const { activeScreen, setActiveScreen, user } = useAppStore();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const canAccess = (id: ScreenId) => {
    if (!user) return false;
    return user.screensAccess.includes(id);
  };

  const handleNav = (id: ScreenId) => {
    setActiveScreen(id);
    setMobileMenuOpen(false);
  };

  const accessibleTabs = CDC_TABS.filter(t => canAccess(t.id));
  const accessibleExtras = EXTRA_ITEMS.filter(t => canAccess(t.id));

  // 🔹 Fusion unique pour le rendu desktop/tablette
  const navItems = [
    ...accessibleTabs.map(t => ({ id: t.id, label: t.label, shortLabel: t.shortLabel, icon: t.icon })),
    ...accessibleExtras.map(e => ({ id: e.id, label: e.label, icon: e.icon }))
  ];

  const isActive = (id: ScreenId) => activeScreen === id;

  /* ── Bouton de navigation (Desktop/Tablet) ────────────────── */
  const renderTabButton = (
    item: { id: ScreenId; label: string; shortLabel?: string; icon: React.ComponentType<{ className?: string }> }
  ) => {
    const Icon = item.icon;
    const active = isActive(item.id);

    return (
      <button
        key={item.id}
        onClick={() => handleNav(item.id)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-200 shrink-0 whitespace-nowrap touch-manipulation',
          active
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
        )}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{item.label}</span>
        {active && (
          <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary" />
        )}
      </button>
    );
  };

  /* ── Mobile : Barre compacte + Sheet ──────────────────────── */
  if (isMobile) {
    return (
      <>
        <nav className="flex items-center gap-1 overflow-x-auto px-2 py-1.5 border-b border-border/40 bg-background scrollbar-thin" role="navigation" aria-label="Navigation principale">
          {accessibleTabs.map(tab => {
            const Icon = tab.icon;
            const active = isActive(tab.id);
            return (
              <button
                key={tab.id}
                onClick={() => handleNav(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors shrink-0 min-h-[36px] touch-manipulation',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden xs:inline">{tab.shortLabel}</span>
              </button>
            );
          })}
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 h-8 px-2 min-w-[36px]"
            onClick={() => setMobileMenuOpen(true)}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </nav>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh]">
            <SheetTitle className="text-sm font-bold mb-3 flex items-center gap-2">
              <span>Menu complet</span>
              <span className="text-xs font-normal text-muted-foreground">({navItems.length} modules)</span>
            </SheetTitle>
            <ScrollArea className="h-[calc(85vh-60px)]">
              <div className="space-y-4 pb-4">
                {accessibleTabs.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">CDC</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {accessibleTabs.map(tab => {
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => handleNav(tab.id)}
                            className={cn(
                              'flex items-center gap-2 rounded-lg p-3 text-sm font-medium transition-colors',
                              activeScreen === tab.id ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-foreground hover:bg-muted'
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {accessibleExtras.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">Modules supplémentaires</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {accessibleExtras.map(item => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleNav(item.id)}
                            className={cn(
                              'flex items-center gap-2 rounded-lg p-3 text-sm font-medium transition-colors',
                              activeScreen === item.id ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-foreground hover:bg-muted'
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  /* ── Desktop/Tablet : Défilement horizontal fluide ────────── */
  return (
    <nav
      className="flex items-center gap-1.5 overflow-x-auto px-2 py-2 scrollbar-thin scroll-smooth snap-x snap-mandatory"
      role="navigation"
      aria-label="Navigation principale"
    >
      {navItems.map(item => renderTabButton(item))}
    </nav>
  );
}