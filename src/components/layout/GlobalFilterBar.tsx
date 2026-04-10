import { useState } from 'react';
import { RotateCcw, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { YEARS, QUARTERS, MONTHS, DIRECTIONS } from '@/lib/constants';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

export function GlobalFilterBar() {
  const { filters, setFilters, resetFilters } = useAppStore();
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(!isMobile);

  const hasActiveFilters = filters.quarter !== null || filters.month !== null || filters.direction !== null;

  const filterContent = (
    <div className="flex flex-wrap items-center gap-2">
      {/* Année */}
      <Select
        value={filters.year?.toString() ?? ''}
        onValueChange={(v) => setFilters({ year: v ? Number(v) : null })}
      >
        <SelectTrigger className="h-8 w-24 text-xs">
          <SelectValue placeholder="Année" />
        </SelectTrigger>
        <SelectContent>
          {YEARS.map((y) => (
            <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Trimestre */}
      <Select
        value={filters.quarter?.toString() ?? '__all__'}
        onValueChange={(v) => setFilters({ quarter: v === '__all__' ? null : Number(v) })}
      >
        <SelectTrigger className="h-8 w-20 text-xs">
          <SelectValue placeholder="Trim." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous</SelectItem>
          {QUARTERS.map((q) => (
            <SelectItem key={q.value} value={q.value.toString()}>{q.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Mois */}
      <Select
        value={filters.month?.toString() ?? '__all__'}
        onValueChange={(v) => setFilters({ month: v === '__all__' ? null : Number(v) })}
      >
        <SelectTrigger className="h-8 w-28 text-xs">
          <SelectValue placeholder="Mois" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous</SelectItem>
          {MONTHS.map((m) => (
            <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Direction */}
      <Select
        value={filters.direction ?? '__all__'}
        onValueChange={(v) => setFilters({ direction: v === '__all__' ? null : v })}
      >
        <SelectTrigger className="h-8 w-24 text-xs">
          <SelectValue placeholder="Direction" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Toutes</SelectItem>
          {DIRECTIONS.map((d) => (
            <SelectItem key={d} value={d}>{d}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Reset */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 px-2 text-xs">
          <RotateCcw className="mr-1 h-3 w-3" />
          Réinitialiser
        </Button>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen} className="border-b bg-muted/30 px-3 py-1.5">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="w-full justify-between h-8 text-xs">
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filtres
              {hasActiveFilters && (
                <span className="h-2 w-2 rounded-full bg-primary" />
              )}
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-1.5 pb-1">
          {filterContent}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <div className="flex items-center gap-3 border-b bg-muted/30 px-4 py-1.5">
      <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      {filterContent}
    </div>
  );
}
