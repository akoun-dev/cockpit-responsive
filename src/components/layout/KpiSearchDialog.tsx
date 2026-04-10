import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { BarChart3 } from 'lucide-react';
import type { ScreenId } from '@/types';

interface KpiSearchResult {
  kpi_code: string;
  kpi_label: string;
  screen: string;
  value_num: number | null;
  unit: string;
  status: string;
}

interface KpiSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KpiSearchDialog({ open, onOpenChange }: KpiSearchDialogProps) {
  const [results, setResults] = useState<KpiSearchResult[]>([]);
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);
  const setSelectedKpiCode = useAppStore((s) => s.setSelectedKpiCode);

  // Load all KPIs once when dialog opens (for client-side filtering by cmdk)
  useEffect(() => {
    if (!open) return;
    const year = new Date().getFullYear();
    supabase
      .from('kpi_values')
      .select('kpi_code, kpi_label, screen, value_num, unit, status')
      .eq('period_year', year)
      .order('kpi_label')
      .limit(500)
      .then(({ data }) => {
        if (data) {
          // Deduplicate by kpi_code
          const seen = new Set<string>();
          const unique = (data as KpiSearchResult[]).filter((r) => {
            if (seen.has(r.kpi_code)) return false;
            seen.add(r.kpi_code);
            return true;
          });
          setResults(unique);
        }
      });
  }, [open]);

  const handleSelect = (kpiCode: string, screen: string) => {
    setActiveScreen(screen as ScreenId);
    setSelectedKpiCode(kpiCode);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Rechercher un KPI par nom ou code…" />
      <CommandList>
        <CommandEmpty>Aucun indicateur trouvé.</CommandEmpty>
        <CommandGroup heading="Indicateurs">
          {results.map((r) => (
            <CommandItem
              key={r.kpi_code}
              value={`${r.kpi_code} ${r.kpi_label}`}
              onSelect={() => handleSelect(r.kpi_code, r.screen)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="text-sm font-medium">{r.kpi_label}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{r.kpi_code}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">
                  {r.value_num !== null ? r.value_num.toLocaleString('fr-FR') : '—'}
                </span>
                <div
                  className={`h-2 w-2 rounded-full ${
                    r.status === 'green'
                      ? 'bg-ansut-success'
                      : r.status === 'red'
                      ? 'bg-ansut-danger'
                      : r.status === 'orange'
                      ? 'bg-ansut-warning'
                      : 'bg-ansut-gray'
                  }`}
                />
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
