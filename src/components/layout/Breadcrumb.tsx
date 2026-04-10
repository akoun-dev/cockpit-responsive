import { ChevronRight, ArrowLeft, Home } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { NAV_ITEMS } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function Breadcrumb() {
  const { activeScreen, canGoBack, goBack, setActiveScreen, selectedKpiCode, setSelectedKpiCode } = useAppStore();
  const currentNav = NAV_ITEMS.find((n) => n.id === activeScreen);

  const crumbs: { label: string; onClick?: () => void }[] = [
    { label: 'Accueil', onClick: activeScreen !== 'accueil' ? () => setActiveScreen('accueil') : undefined },
  ];

  if (activeScreen !== 'accueil') {
    crumbs.push({
      label: currentNav?.label ?? activeScreen,
      onClick: selectedKpiCode ? () => setSelectedKpiCode(null) : undefined,
    });
  }

  if (selectedKpiCode) {
    crumbs.push({ label: selectedKpiCode });
  }

  return (
    <div className="flex items-center gap-1.5 text-sm">
      {canGoBack && (
        <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={goBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
      )}
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
          {i === 0 && <Home className="h-3.5 w-3.5 text-muted-foreground" />}
          {crumb.onClick ? (
            <button
              onClick={crumb.onClick}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {crumb.label}
            </button>
          ) : (
            <span className={cn(i === crumbs.length - 1 ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              {crumb.label}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
