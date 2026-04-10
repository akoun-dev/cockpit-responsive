import { Bot } from 'lucide-react';
import type { ScreenId } from '@/types';
import { cn } from '@/lib/utils';

interface SideNavFooterProps {
  user: { fullName: string; role: string } | null;
  activeScreen: ScreenId;
  showLabels: boolean;
  onSelectScreen: (id: ScreenId) => void;
}

export function SideNavFooter({ user, activeScreen, showLabels, onSelectScreen }: SideNavFooterProps) {
  if (!user) return null;

  return (
    <div className="border-t border-sidebar-border">
      <button
        onClick={() => onSelectScreen('ia_suta')}
        className={cn(
          'flex w-full items-center gap-3 px-3 py-3 text-sm font-medium transition-colors',
          activeScreen === 'ia_suta'
            ? 'bg-sidebar-accent text-sidebar-foreground border-l-[3px] border-l-[hsl(var(--suta-purple))]'
            : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50',
        )}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[hsl(var(--suta-purple))]">
          <Bot className="h-4 w-4 text-white" />
        </div>
        {showLabels && (
          <div className="text-left">
            <p className="text-xs font-bold text-sidebar-foreground">SUTA AI</p>
            <p className="text-xs text-sidebar-foreground/50">Copilote</p>
          </div>
        )}
      </button>
      {showLabels && (
        <div className="border-t border-sidebar-border px-3 py-3">
          <p className="truncate text-xs font-medium text-sidebar-foreground">{user.fullName}</p>
          <p className="truncate text-xs text-sidebar-foreground/60">{user.role.toUpperCase()}</p>
        </div>
      )}
    </div>
  );
}
