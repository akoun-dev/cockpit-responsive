import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { RotateCcw, SlidersHorizontal, ChevronDown, CalendarIcon } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { YEARS, QUARTERS, MONTHS, DIRECTIONS, REGIONS } from '@/lib/constants';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { ExportButtons } from './ExportButtons';
import { cn } from '@/lib/utils';
import type { ScreenId, KpiValue } from '@/types';

interface FilterPanelProps {
  screenId: ScreenId;
  extraFilters?: React.ReactNode;
  exportData?: KpiValue[];
  screenLabel?: string;
}

const SCREENS_WITH_DIRECTION: ScreenId[] = [
  'gouvernance', 'finance', 'operationnel', 'rh',
];

const SCREENS_WITH_REGION: ScreenId[] = [
  'cartographie', 'operationnel', 'projets', 'analyse_regionale',
];

const SCREENS_WITH_PROJECT: ScreenId[] = [
  'projets', 'finance', 'pta',
];

export function FilterPanel({ screenId, extraFilters, exportData, screenLabel }: FilterPanelProps) {
  const { filters, setFilters, resetFilters } = useAppStore();
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(!isMobile);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);

  const showDirection = SCREENS_WITH_DIRECTION.includes(screenId);
  const showRegion = SCREENS_WITH_REGION.includes(screenId);
  const showProject = SCREENS_WITH_PROJECT.includes(screenId);

  useEffect(() => {
    if (!showProject) return;
    supabase
      .from('projects')
      .select('id, name')
      .order('name')
      .then(({ data }) => {
        if (data) setProjects(data);
      });
  }, [showProject]);

  const filterContent = (
    <div className="flex flex-wrap items-center gap-2 md:gap-3">
      {/* Year */}
      <Select
        value={filters.year?.toString() ?? ''}
        onValueChange={(v) => setFilters({ year: v ? Number(v) : null })}
      >
        <SelectTrigger className="w-24 md:w-28">
          <SelectValue placeholder="Année" />
        </SelectTrigger>
        <SelectContent>
          {YEARS.map((y) => (
            <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Quarter */}
      <Select
        value={filters.quarter?.toString() ?? '__all__'}
        onValueChange={(v) => setFilters({ quarter: v === '__all__' ? null : Number(v) })}
      >
        <SelectTrigger className="w-20 md:w-24">
          <SelectValue placeholder="Trim." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous</SelectItem>
          {QUARTERS.map((q) => (
            <SelectItem key={q.value} value={q.value.toString()}>{q.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Month */}
      <Select
        value={filters.month?.toString() ?? '__all__'}
        onValueChange={(v) => setFilters({ month: v === '__all__' ? null : Number(v) })}
      >
        <SelectTrigger className="w-28 md:w-32">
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
      {showDirection && (
        <Select
          value={filters.direction ?? '__all__'}
          onValueChange={(v) => setFilters({ direction: v === '__all__' ? null : v })}
        >
          <SelectTrigger className="w-24 md:w-28">
            <SelectValue placeholder="Direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Toutes</SelectItem>
            {DIRECTIONS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Region */}
      {showRegion && (
        <Select
          value={filters.region ?? '__all__'}
          onValueChange={(v) => setFilters({ region: v === '__all__' ? null : v })}
        >
          <SelectTrigger className="w-28 md:w-32">
            <SelectValue placeholder="Région" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Toutes</SelectItem>
            {REGIONS.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Project */}
      {showProject && (
        <Select
          value={filters.project ?? '__all__'}
          onValueChange={(v) => setFilters({ project: v === '__all__' ? null : v })}
        >
          <SelectTrigger className="w-36 md:w-44">
            <SelectValue placeholder="Projet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tous</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {extraFilters}

      {/* R06: Plage de dates */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !filters.startDate && "text-muted-foreground")}>
            <CalendarIcon className="h-3.5 w-3.5" />
            {filters.startDate ? format(parseISO(filters.startDate), 'dd/MM/yy', { locale: fr }) : 'Début'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={filters.startDate ? parseISO(filters.startDate) : undefined}
            onSelect={(d) => setFilters({ startDate: d ? d.toISOString().slice(0, 10) : null })}
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !filters.endDate && "text-muted-foreground")}>
            <CalendarIcon className="h-3.5 w-3.5" />
            {filters.endDate ? format(parseISO(filters.endDate), 'dd/MM/yy', { locale: fr }) : 'Fin'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={filters.endDate ? parseISO(filters.endDate) : undefined}
            onSelect={(d) => setFilters({ endDate: d ? d.toISOString().slice(0, 10) : null })}
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>

      {/* Reset */}
      <Button variant="ghost" size="sm" onClick={resetFilters}>
        <RotateCcw className="mr-1 h-4 w-4" />
        <span className="hidden sm:inline">Réinitialiser</span>
      </Button>

      {/* Export */}
      {exportData && screenLabel && (
        <ExportButtons data={exportData} screenLabel={screenLabel} />
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <div className="rounded-lg border bg-card p-2">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between">
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Filtres
              </span>
              <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            {filterContent}
          </CollapsibleContent>
        </div>
      </Collapsible>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
      {filterContent}
    </div>
  );
}
