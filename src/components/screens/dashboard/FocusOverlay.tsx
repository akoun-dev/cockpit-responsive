import { X, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/lib/utils';

export function FocusOverlay() {
  const { focusedWidget, setFocusedWidget } = useAppStore();

  if (!focusedWidget) return null;

  return (
    <div className="fixed top-20 right-6 z-50 animate-fade-in">
      <Button
        size="sm"
        variant="outline"
        className="rounded-full bg-card shadow-lg border-destructive/30 text-destructive hover:bg-destructive/10"
        onClick={() => setFocusedWidget(null)}
      >
        <X className="h-3.5 w-3.5 mr-1.5" />
        Quitter le focus
      </Button>
    </div>
  );
}

/** Utility: returns CSS classes for a widget based on focus state */
export function useFocusClasses(widgetId: string) {
  const { focusedWidget } = useAppStore();
  if (!focusedWidget) return '';
  if (focusedWidget === widgetId) return 'relative z-10 ring-2 ring-[hsl(var(--suta-purple))] shadow-xl scale-[1.01] transition-all duration-300';
  return 'opacity-20 blur-[3px] grayscale pointer-events-none transition-all duration-500';
}
