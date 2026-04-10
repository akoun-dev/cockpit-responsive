import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

export interface PtaFilterState {
  axis: string | null;
  status: string | null;
  quarter: number | null;
  responsible: string | null;
}

interface PtaFiltersProps {
  filters: PtaFilterState;
  onChange: (f: PtaFilterState) => void;
  axes: string[];
  responsibles: string[];
}

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Non démarré' },
  { value: 'in_progress', label: 'En cours' },
  { value: 'delayed', label: 'En retard' },
  { value: 'completed', label: 'Terminé' },
];

export function PtaFilters({ filters, onChange, axes, responsibles }: PtaFiltersProps) {
  const hasFilters = filters.axis || filters.status || filters.quarter || filters.responsible;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={filters.axis ?? '__all__'}
        onValueChange={(v) => onChange({ ...filters, axis: v === '__all__' ? null : v })}
      >
        <SelectTrigger className="w-[200px] h-8 text-xs">
          <SelectValue placeholder="Axe stratégique" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous les axes</SelectItem>
          {axes.map((a) => (
            <SelectItem key={a} value={a}>{a.length > 35 ? a.slice(0, 32) + '…' : a}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.status ?? '__all__'}
        onValueChange={(v) => onChange({ ...filters, status: v === '__all__' ? null : v })}
      >
        <SelectTrigger className="w-[150px] h-8 text-xs">
          <SelectValue placeholder="Statut" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous statuts</SelectItem>
          {STATUS_OPTIONS.map((s) => (
            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.quarter != null ? String(filters.quarter) : '__all__'}
        onValueChange={(v) => onChange({ ...filters, quarter: v === '__all__' ? null : Number(v) })}
      >
        <SelectTrigger className="w-[100px] h-8 text-xs">
          <SelectValue placeholder="Trimestre" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous</SelectItem>
          <SelectItem value="1">T1</SelectItem>
          <SelectItem value="2">T2</SelectItem>
          <SelectItem value="3">T3</SelectItem>
          <SelectItem value="4">T4</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.responsible ?? '__all__'}
        onValueChange={(v) => onChange({ ...filters, responsible: v === '__all__' ? null : v })}
      >
        <SelectTrigger className="w-[180px] h-8 text-xs">
          <SelectValue placeholder="Responsable" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">Tous</SelectItem>
          {responsibles.map((r) => (
            <SelectItem key={r} value={r}>{r}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-xs"
          onClick={() => onChange({ axis: null, status: null, quarter: null, responsible: null })}
        >
          <RotateCcw className="mr-1 h-3 w-3" /> Réinitialiser
        </Button>
      )}
    </div>
  );
}
