import { ChevronDown } from 'lucide-react';
import { Sparkles } from 'lucide-react';
import type { ScreenId } from '@/types';
import { cn } from '@/lib/utils';
import { ICON_MAP, IA_ROLE_SUBTITLES, type NavGroup } from './SideNavConfig';
import { getModuleHealth } from './SideNavHealth';

interface SideNavGroupProps {
  group: NavGroup;
  groupIndex: number;
  totalGroups: number;
  activeScreen: ScreenId;
  showLabels: boolean;
  isIaMode: boolean;
  healthScore: number;
  isOpen: boolean;
  onToggle: (label: string) => void;
  onSelectScreen: (id: ScreenId) => void;
  canAccess: (id: string) => boolean;
}

export function SideNavGroup({
  group,
  groupIndex,
  totalGroups,
  activeScreen,
  showLabels,
  isIaMode,
  healthScore,
  isOpen,
  onToggle,
  onSelectScreen,
  canAccess,
}: SideNavGroupProps) {
  const accessibleItems = group.items.filter((item) => canAccess(item.id));
  if (accessibleItems.length === 0) return null;

  const isCollapsible = group.collapsible && showLabels;
  const iaRole = isIaMode && group.label ? IA_ROLE_SUBTITLES[group.label] : null;
  const moduleHealth = isIaMode ? getModuleHealth(group.label, healthScore) : null;

  return (
    <div className="space-y-0.5">
      {/* Group label with health dot */}
      {group.label && showLabels && (
        <div>
          <button
            onClick={() => isCollapsible && onToggle(group.label)}
            className={cn(
              'flex w-full items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider text-sidebar-foreground/50',
              isCollapsible && 'cursor-pointer hover:text-sidebar-foreground/70',
            )}
          >
            <span className="flex items-center gap-2">
              {moduleHealth && (
                <span
                  className={cn(
                    'inline-block h-2 w-2 rounded-full shrink-0 transition-colors',
                    
                  )}
                  style={{ background: moduleHealth.color }}
                />
              )}
              {group.label}
            </span>
            {isCollapsible && (
              <ChevronDown className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')} />
            )}
          </button>
          {iaRole && iaRole.label && (
            <p className="flex items-center gap-1.5 px-3 -mt-1 mb-1 text-xs text-[hsl(var(--suta-purple-light))]">
              <Sparkles className="h-2.5 w-2.5" />
              {iaRole.label}
            </p>
          )}
        </div>
      )}

      {/* Items */}
      {isOpen && accessibleItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive = activeScreen === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelectScreen(item.id)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={item.label}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-sidebar-accent text-sidebar-foreground border-l-[3px] border-l-[hsl(var(--ansut-orange))] shadow-sm'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
            )}
            title={item.label}
          >
            {Icon && <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />}
            {showLabels && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}

      {/* Separator between groups */}
      {groupIndex < totalGroups - 1 && (
        <div className="mx-2 my-1 border-t border-sidebar-border/50" />
      )}
    </div>
  );
}
