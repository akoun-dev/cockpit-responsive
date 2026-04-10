import { useState, useCallback } from 'react';
import { Settings2, GripVertical, Eye, EyeOff, RotateCcw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import type { DashboardPrefs } from '@/hooks/useDashboardPreferences';
import { ALL_WIDGETS } from '@/hooks/useDashboardPreferences';

interface Props {
  prefs: DashboardPrefs;
  onSave: (prefs: DashboardPrefs) => void;
  onReset: () => void;
}

export function DashboardSettingsButton({ prefs, onSave, onReset }: Props) {
  const [open, setOpen] = useState(false);
  const [localOrder, setLocalOrder] = useState<string[]>(prefs.widgetOrder);
  const [localHidden, setLocalHidden] = useState<string[]>(prefs.hiddenWidgets);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const handleOpen = (isOpen: boolean) => {
    if (isOpen) {
      setLocalOrder([...prefs.widgetOrder]);
      setLocalHidden([...prefs.hiddenWidgets]);
    }
    setOpen(isOpen);
  };

  const toggleVisibility = (id: string) => {
    setLocalHidden((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleDragStart = (idx: number) => {
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    const newOrder = [...localOrder];
    const [moved] = newOrder.splice(dragIdx, 1);
    newOrder.splice(idx, 0, moved);
    setLocalOrder(newOrder);
    setDragIdx(idx);
  };

  const handleDragEnd = () => {
    setDragIdx(null);
  };

  const handleSave = () => {
    onSave({ widgetOrder: localOrder, hiddenWidgets: localHidden });
    setOpen(false);
  };

  const handleReset = () => {
    onReset();
    setOpen(false);
  };

  const widgetMap = new Map(ALL_WIDGETS.map((w) => [w.id, w]));

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleOpen(true)}
        className="gap-1.5"
      >
        <Settings2 className="h-4 w-4" />
        Personnaliser
      </Button>

      <Dialog open={open} onOpenChange={handleOpen}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-primary" />
              Personnaliser le tableau de bord
            </DialogTitle>
            <DialogDescription>
              Activez/désactivez les widgets et réordonnez-les par glisser-déposer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1 py-2">
            {localOrder.map((widgetId, idx) => {
              const w = widgetMap.get(widgetId);
              if (!w) return null;
              const isHidden = localHidden.includes(widgetId);

              return (
                <div
                  key={widgetId}
                  draggable
                  onDragStart={() => handleDragStart(idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border bg-card p-3 transition-all cursor-grab active:cursor-grabbing',
                    dragIdx === idx && 'ring-2 ring-primary/30 shadow-md',
                    isHidden && 'opacity-50'
                  )}
                >
                  <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {w.label}
                    </p>
                  </div>
                  <Switch
                    checked={!isHidden}
                    onCheckedChange={() => toggleVisibility(widgetId)}
                  />
                  {isHidden ? (
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-primary" />
                  )}
                </div>
              );
            })}
          </div>

          <Separator />

          <DialogFooter className="flex-row gap-2 sm:justify-between">
            <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1 text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                Annuler
              </Button>
              <Button size="sm" onClick={handleSave}>
                Enregistrer
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
