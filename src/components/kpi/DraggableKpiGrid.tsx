import { useState, useCallback, type ReactNode } from 'react';
import { GripVertical, Settings2, Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface GridItem {
  id: string;
  node: ReactNode;
  /** Grid column span override, e.g. 'md:col-span-2' */
  colSpan?: string;
}

interface DraggableKpiGridProps {
  items: GridItem[];
  onReorder: (newOrder: string[]) => void;
  onReset?: () => void;
  columns?: number;
  className?: string;
}

/**
 * A grid of KPI cards that supports drag & drop reordering.
 * Toggle edit mode with the gear button. Order is persisted via onReorder callback.
 */
export function DraggableKpiGrid({
  items,
  onReorder,
  onReset,
  columns = 4,
  className,
}: DraggableKpiGridProps) {
  const [editMode, setEditMode] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, idx: number) => {
    setDragIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setOverIdx(idx);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === dropIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const ids = items.map((i) => i.id);
    const [moved] = ids.splice(dragIdx, 1);
    ids.splice(dropIdx, 0, moved);
    onReorder(ids);
    setDragIdx(null);
    setOverIdx(null);
  }, [dragIdx, items, onReorder]);

  const handleDragEnd = useCallback(() => {
    setDragIdx(null);
    setOverIdx(null);
  }, []);

  const colClass =
    columns === 4 ? 'md:grid-cols-4' :
    columns === 3 ? 'md:grid-cols-3' :
    columns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-4';

  return (
    <div className={cn('space-y-3', className)}>
      {/* Edit toolbar */}
      <div className="flex items-center justify-end gap-1.5">
        {editMode && onReset && (
          <Button variant="ghost" size="sm" className="gap-1 text-xs text-muted-foreground" onClick={() => { onReset(); setEditMode(false); }}>
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser
          </Button>
        )}
        <Button
          variant={editMode ? 'default' : 'ghost'}
          size="sm"
          className="gap-1 text-xs"
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? <Check className="h-3.5 w-3.5" /> : <Settings2 className="h-3.5 w-3.5" />}
          {editMode ? 'Terminer' : 'Réorganiser'}
        </Button>
      </div>

      {/* Grid */}
      <div className={cn('grid grid-cols-1 gap-4', colClass)}>
        {items.map((item, idx) => (
          <div
            key={item.id}
            draggable={editMode}
            onDragStart={(e) => handleDragStart(e, idx)}
            onDragOver={(e) => handleDragOver(e, idx)}
            onDrop={(e) => handleDrop(e, idx)}
            onDragEnd={handleDragEnd}
            className={cn(
              'relative transition-all duration-200',
              item.colSpan,
              editMode && 'cursor-grab active:cursor-grabbing',
              editMode && dragIdx === idx && 'opacity-40 scale-[0.97]',
              editMode && overIdx === idx && dragIdx !== idx && 'ring-2 ring-primary/40 rounded-xl shadow-lg',
            )}
          >
            {editMode && (
              <div className="absolute -top-1.5 -left-1.5 z-20 bg-primary text-primary-foreground rounded-full p-1 shadow-md cursor-grab">
                <GripVertical className="h-3 w-3" />
              </div>
            )}
            {item.node}
          </div>
        ))}
      </div>
    </div>
  );
}
