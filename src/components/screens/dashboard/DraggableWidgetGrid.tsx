import { useState, useCallback, type ReactNode } from 'react';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DraggableItem {
  id: string;
  node: ReactNode;
}

interface DraggableWidgetGridProps {
  items: DraggableItem[];
  onReorder: (newOrder: string[]) => void;
  editMode: boolean;
  className?: string;
}

export function DraggableWidgetGrid({ items, onReorder, editMode, className }: DraggableWidgetGridProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const handleDragStart = useCallback((idx: number) => {
    setDragIdx(idx);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setOverIdx(idx);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIdx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === dropIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const newOrder = items.map((i) => i.id);
    const [moved] = newOrder.splice(dragIdx, 1);
    newOrder.splice(dropIdx, 0, moved);
    onReorder(newOrder);
    setDragIdx(null);
    setOverIdx(null);
  }, [dragIdx, items, onReorder]);

  const handleDragEnd = useCallback(() => {
    setDragIdx(null);
    setOverIdx(null);
  }, []);

  return (
    <div className={cn('space-y-6', className)}>
      {items.map((item, idx) => (
        <div
          key={item.id}
          draggable={editMode}
          onDragStart={() => handleDragStart(idx)}
          onDragOver={(e) => handleDragOver(e, idx)}
          onDrop={(e) => handleDrop(e, idx)}
          onDragEnd={handleDragEnd}
          className={cn(
            'relative transition-all duration-200',
            editMode && 'cursor-grab active:cursor-grabbing',
            editMode && dragIdx === idx && 'opacity-50 scale-[0.98]',
            editMode && overIdx === idx && dragIdx !== idx && 'ring-2 ring-primary/30 rounded-xl',
          )}
        >
          {editMode && (
            <div className="absolute -left-2 top-1/2 -translate-y-1/2 z-10 bg-card border border-border rounded-md p-1 shadow-sm opacity-60 hover:opacity-100 transition-opacity">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
          )}
          {item.node}
        </div>
      ))}
    </div>
  );
}
