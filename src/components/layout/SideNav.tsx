import { useState } from 'react';
import type { ScreenId } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import logoAnsut from '@/assets/logo-ansut.jpg';
import { PRIMARY_ITEMS, SECONDARY_ITEMS, BOTTOM_ITEMS, ICON_MAP } from './SideNavConfig';
import { ChevronDown, AlertTriangle } from 'lucide-react';
import { useDashboardStats } from '@/hooks/useDashboardStats';

/* ── NavContent ────────────────────────────────────────────────── */

function NavContent({ onItemClick }: { onItemClick?: () => void }) {
  const { user, activeScreen, setActiveScreen, isSidebarOpen } = useAppStore();
  const isMobile = useIsMobile();
  const showLabels = isMobile || isSidebarOpen;
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: stats } = useDashboardStats();

  // Critical alert items — show red dot when data is critical
  const criticalItems = new Set<ScreenId>();
  if (stats) {
    if (stats.budgetExecution <= 5) criticalItems.add('finance');
    if (stats.risquesCritiques >= 10) criticalItems.add('risque');
    if (stats.pendingDecisionsCount >= 5) criticalItems.add('historique_decisions');
    if (stats.projectsCritiques >= 5) criticalItems.add('projets');
  }

  const canAccess = (id: string) => {
    if (!user) return false;
    return user.screensAccess.includes(id as ScreenId);
  };

  const handleSelectScreen = (id: ScreenId) => {
    setActiveScreen(id);
    onItemClick?.();
  };

  const renderItem = (item: { id: ScreenId; label: string; icon: string }) => {
    if (!canAccess(item.id)) return null;
    const Icon = ICON_MAP[item.icon];
    const isActive = activeScreen === item.id;
    const isSuta = item.id === 'ia_suta';
    const isCritical = criticalItems.has(item.id);

    return (
      <button
        key={item.id}
        onClick={() => handleSelectScreen(item.id)}
        aria-current={isActive ? 'page' : undefined}
        aria-label={item.label}
        className={cn(
          'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200 relative',
          isActive
            ? 'bg-sidebar-accent text-sidebar-foreground sidebar-active-glow'
            : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
          isSuta && !isActive && 'text-[hsl(var(--suta-purple-light))] bg-gradient-to-r from-[hsl(var(--suta-purple)/.12)] to-[hsl(var(--accent)/.08)] shadow-[0_0_20px_hsl(234_89%_67%_/_0.18),_0_0_40px_hsl(234_89%_67%_/_0.08)]',
        )}
        title={item.label}
      >
        {Icon && (
          <div className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg shrink-0 transition-all duration-200',
            isActive
              ? 'bg-primary text-primary-foreground shadow-[0_0_12px_hsl(var(--primary)/.4)]'
              : 'group-hover:bg-sidebar-accent/80',
            isSuta && !isActive ? 'bg-[hsl(var(--suta-purple)/.2)] text-[hsl(var(--suta-purple))] suta-border-animated' : '',
          )}>
            <Icon className={cn(
              'h-4 w-4 transition-all duration-200',
              isActive && 'drop-shadow-[0_0_4px_hsl(var(--primary-foreground)/.3)]',
              isSuta && !isActive && '','
            )} aria-hidden="true" />
          </div>
        )}
        {showLabels && (
          <span className="truncate flex items-center gap-1.5">
            {item.label}
            {isSuta && (
              <span className="text-xs font-bold px-1.5 py-0.5 rounded-full bg-[hsl(var(--suta-purple)/.2)] text-[hsl(var(--suta-purple))] shadow-[0_0_8px_hsl(var(--suta-purple)/.3)]">
                IA
              </span>
            )}
            {isCritical && !isActive && (
              <span className="flex h-2 w-2 rounded-full bg-destructive animate-pulse shadow-[0_0_6px_hsl(var(--destructive)/.6)]" title="Alerte critique" />
            )}
          </span>
        )}
      </button>
    );
  };

  const accessibleSecondary = SECONDARY_ITEMS.filter(item => canAccess(item.id));

  return (
    <>
      {/* Logo */}
      <div className="flex h-14 items-center gap-3 px-3">
        <img src={logoAnsut} alt="Logo ANSUT" className="h-9 w-9 rounded-lg object-contain bg-card shadow-md" />
        {showLabels && (
          <span className="text-sm font-bold tracking-wide text-sidebar-foreground">ANSUT</span>
        )}
      </div>

      {/* Primary nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3 scrollbar-thin" role="navigation" aria-label="Menu principal">
        {PRIMARY_ITEMS.map(renderItem)}

        {/* Separator */}
        <div className="mx-2 my-3 border-t border-sidebar-border/20" />

        {/* More section */}
        {accessibleSecondary.length > 0 && showLabels && (
          <>
            <button
              onClick={() => setMoreOpen(!moreOpen)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider text-sidebar-foreground/40 hover:text-sidebar-foreground/60 transition-colors"
            >
              <span>Plus</span>
              <ChevronDown className={cn('h-3 w-3 transition-transform', moreOpen && 'rotate-180')} />
            </button>
            {moreOpen && (
              <div className="space-y-1 animate-fade-up">
                {accessibleSecondary.map(renderItem)}
              </div>
            )}
          </>
        )}

        {/* Separator before bottom */}
        <div className="mx-2 my-3 border-t border-sidebar-border/20" />

        {/* Bottom items */}
        {BOTTOM_ITEMS.map(renderItem)}
      </nav>

      {/* User footer */}
      {user && showLabels && (
        <div className="border-t border-sidebar-border/30 px-3 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-[0_0_10px_hsl(var(--primary)/.3)]">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-sidebar-foreground">{user.fullName}</p>
              <p className="truncate text-xs text-sidebar-foreground/50">{user.role.toUpperCase()}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── SideNav export ────────────────────────────────────────────── */

export function SideNav() {
  const { isSidebarOpen, toggleSidebar } = useAppStore();
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet open={isSidebarOpen} onOpenChange={toggleSidebar}>
        <SheetContent side="left" className="w-64 p-0 bg-sidebar backdrop-blur-xl">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-full flex-col">
            <NavContent onItemClick={toggleSidebar} />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-full flex-col border-r border-sidebar-border/30 transition-all duration-300 sidebar-glass',
        isSidebarOpen ? 'w-56' : 'w-16',
      )}
    >
      <NavContent />
    </aside>
  );
}
