import { useState, useCallback, useEffect, type ReactNode } from 'react';
import { GripVertical, Check, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DraggableModuleGridProps {
  /** Unique key for persisting order, e.g. "gouvernance-ratios" */
  storageKey: string;
  children: ReactNode[];
  className?: string;
}

/**
 * R04: Reusable drag-and-drop wrapper for module KPI grids.
 * Persists card order per module in localStorage.
 */
export function DraggableModuleGrid({ storageKey, children, className }: DraggableModuleGridProps) {
  const items = children.filter(Boolean);
  const defaultOrder = items.map((_, i) => i);

  const [order, setOrder] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(`grid-order-${storageKey}`);
      if (saved) {
        const parsed = JSON.parse(saved) as number[];
        // Validate: must have same length as items
        if (parsed.length === items.length) return parsed;
      }
    } catch { /* ignore */ }
    return defaultOrder;
  });

  const [editMode, setEditMode] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  // Sync order when children count changes
  useEffect(() => {
    if (order.length !== items.length) {
      setOrder(items.map((_, i) => i));
    }
  }, [items.length, order.length]);

  const saveOrder = useCallback((newOrder: number[]) => {
    setOrder(newOrder);
    localStorage.setItem(`grid-order-${storageKey}`, JSON.stringify(newOrder));
  }, [storageKey]);

  const handleDrop = useCallback((dropIdx: number) => {
    if (dragIdx === null || dragIdx === dropIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const newOrder = [...order];
    const [moved] = newOrder.splice(dragIdx, 1);
    newOrder.splice(dropIdx, 0, moved);
    saveOrder(newOrder);
    setDragIdx(null);
    setOverIdx(null);
  }, [dragIdx, order, saveOrder]);

  const orderedItems = order.map((i) => items[i]).filter(Boolean);

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button
          variant={editMode ? 'default' : 'ghost'}
          size="sm"
          className="gap-1.5 text-xs"
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
          {editMode ? 'Terminer' : 'Réorganiser'}
        </Button>
      </div>
      <div className={cn('grid grid-cols-2 sm:grid-cols-4 gap-4', className)}>
        {orderedItems.map((child, idx) => (
          <div
            key={idx}
            draggable={editMode}
            onDragStart={() => setDragIdx(idx)}
            onDragOver={(e) => { e.preventDefault(); setOverIdx(idx); }}
            onDrop={(e) => { e.preventDefault(); handleDrop(idx); }}
            onDragEnd={() => { setDragIdx(null); setOverIdx(null); }}
            className={cn(
              'relative transition-all duration-200',
              editMode && 'cursor-grab active:cursor-grabbing',
              editMode && dragIdx === idx && 'opacity-50 scale-[0.97]',
              editMode && overIdx === idx && dragIdx !== idx && 'ring-2 ring-primary/30 rounded-xl',
            )}
          >
            {editMode && (
              <div className="absolute -top-1 -right-1 z-10 bg-card border border-border rounded-full p-0.5 shadow-sm opacity-60 hover:opacity-100">
                <GripVertical className="h-3 w-3 text-muted-foreground" />
              </div>
            )}
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
