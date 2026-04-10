import { useState, useCallback } from 'react';
import { Bell, LogOut, X, Search, Maximize } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { useAuth } from '@/hooks/useAuth';
import { useAlerts } from '@/hooks/useAlerts';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { KpiSearchDialog } from './KpiSearchDialog';
import { useKeyboardNav } from '@/hooks/useKeyboardNav';
import { MainNav } from './MainNav';
import logoAnsut from '@/assets/logo-ansut.jpg';

export function TopBar() {
  const { unreadCount, alerts, user, togglePresentationMode } = useAppStore();
  const { signOut } = useAuth();
  const { markRead } = useAlerts();
  const [searchOpen, setSearchOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  useKeyboardNav(openSearch);

  const unreadAlerts = alerts.filter((a) => !a.isRead);

  return (
    <header className="sticky top-0 z-30 border-b border-border/40 bg-background/95 backdrop-blur-xl">
      {/* Row 1: Logo + Actions */}
      <div className="flex h-12 items-center justify-between px-4">
        {/* Left: Logo + Name */}
        <div className="flex items-center gap-2.5">
          <img src={logoAnsut} alt="Logo ANSUT" className="h-8 w-8 rounded-lg object-contain bg-card shadow-sm" />
          <span className="text-sm font-bold tracking-wide text-foreground hidden sm:inline">Cockpit ANSUT</span>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost" size="sm"
            className="h-8 gap-2 text-muted-foreground hover:text-foreground relative overflow-hidden rounded-lg border border-border/50 bg-muted/30 px-3"
            onClick={openSearch}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline text-xs">Rechercher</span>
            <kbd className="hidden md:inline-flex rounded border border-border/50 bg-background/50 px-1.5 py-0.5 text-xs font-mono text-muted-foreground">⌘K</kbd>
          </Button>
          <KpiSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={togglePresentationMode} title="Mode présentation DG (Ctrl+Shift+P)">
            <Maximize className="h-3.5 w-3.5" />
          </Button>

          {/* Alerts bell */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-8 w-8">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-destructive-foreground ">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="border-b px-4 py-3"><h3 className="text-sm font-semibold">Alertes</h3></div>
              <ScrollArea className="max-h-72">
                {unreadAlerts.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">Aucune alerte</p>
                ) : (
                  <div className="divide-y">
                    {unreadAlerts.map((alert) => (
                      <div key={alert.id} className="flex items-start gap-3 px-4 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm leading-snug">{alert.message}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true, locale: fr })}
                          </p>
                        </div>
                        <button onClick={() => markRead(alert.id)} className="shrink-0 rounded p-1 hover:bg-muted" title="Marquer comme lu">
                          <X className="h-3.5 w-3.5 text-muted-foreground" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </PopoverContent>
          </Popover>

          {/* User avatar */}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                  {user.fullName} · {user.role.toUpperCase()}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={signOut} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Row 2: Navigation tabs */}
      <MainNav />
    </header>
  );
}
