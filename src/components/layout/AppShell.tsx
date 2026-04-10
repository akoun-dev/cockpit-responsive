import { useEffect, useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useWebVitals } from '@/hooks/useWebVitals';
import { TopBar } from './TopBar';
import { GlobalFilterBar } from './GlobalFilterBar';
import { NotificationCenter } from './NotificationCenter';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { presentationMode, togglePresentationMode } = useAppStore();
  const { prefs } = useUserPreferences();

  useWebVitals();

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark' || presentationMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    return () => { if (presentationMode) root.classList.remove('dark'); };
  }, [prefs.theme, presentationMode]);

  // Keyboard shortcut: Ctrl+Shift+P to toggle presentation
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        togglePresentationMode();
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [togglePresentationMode]);

  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-50 bg-background overflow-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={togglePresentationMode}
          className="fixed top-4 right-4 z-[60] gap-1.5 bg-card/80 backdrop-blur-sm border border-border text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
          <span className="text-xs">Quitter</span>
        </Button>
        <main className="p-6 md:p-10 lg:p-14" role="main" aria-label="Mode présentation DG">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopBar />
      <GlobalFilterBar />
      <NotificationCenter />
      <main className="flex-1 p-3 md:p-4 lg:p-6" role="main" aria-label="Contenu principal">
        {children}
      </main>
    </div>
  );
}
