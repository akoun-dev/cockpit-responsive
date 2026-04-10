import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { Target, BarChart3 } from 'lucide-react';

interface FrameworkEntry {
  id: string;
  pillar: string;
  level: string;
  level_number: number | null;
  title: string;
  indicator: string;
  unit: string | null;
  baseline: string | null;
  target_2026: string | null;
  target_2027: string | null;
  target_2028: string | null;
  target_2029: string | null;
  target_2030: string | null;
  current_value: string | null;
  status: string | null;
}

const PILLAR_LABELS: Record<string, { label: string; color: string }> = {
  P1: { label: 'Pilier 1 — Connectivité numérique universelle', color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30' },
  P2: { label: 'Pilier 2 — Services numériques & inclusion financière', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30' },
  P3: { label: 'Pilier 3 — Usages digitaux', color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30' },
  P4: { label: 'Pilier 4 — Excellence opérationnelle', color: 'from-violet-500/20 to-violet-600/10 border-violet-500/30' },
};

const LEVEL_BADGE: Record<string, string> = {
  impact: 'bg-primary/10 text-primary border-primary/20',
  effet: 'bg-blue-500/10 text-blue-700 border-blue-200',
  extrant: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
};

export function ResultsFrameworkTab() {
  const [entries, setEntries] = useState<FrameworkEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('results_framework')
        .select('*')
        .order('pillar')
        .order('level')
        .order('level_number');
      if (data) setEntries(data as FrameworkEntry[]);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const pillars = ['P1', 'P2', 'P3', 'P4'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <BarChart3 className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Cadre de Résultats 2026–2030</h2>
      </div>

      {pillars.map((pillar) => {
        const pillarEntries = entries.filter((e) => e.pillar === pillar);
        const config = PILLAR_LABELS[pillar];
        if (pillarEntries.length === 0) return null;

        return (
          <Card key={pillar} className={`border bg-gradient-to-br ${config.color}`}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-primary" />
                {config.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Niveau</TableHead>
                    <TableHead>Indicateur</TableHead>
                    <TableHead className="w-16 text-center">Réf.</TableHead>
                    <TableHead className="w-16 text-center">2026</TableHead>
                    <TableHead className="w-16 text-center">2027</TableHead>
                    <TableHead className="w-16 text-center">2028</TableHead>
                    <TableHead className="w-16 text-center">2029</TableHead>
                    <TableHead className="w-16 text-center">2030</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pillarEntries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${LEVEL_BADGE[entry.level] ?? ''}`}>
                          {entry.level === 'effet' ? `Effet ${entry.level_number ?? ''}` : `Extrant ${entry.level_number ?? ''}`}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="text-xs font-medium text-foreground">{entry.indicator}</p>
                          <p className="text-xs text-muted-foreground">{entry.title}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">{entry.baseline ?? '—'}</TableCell>
                      <TableCell className="text-center text-xs font-medium">{entry.target_2026 ?? '—'}</TableCell>
                      <TableCell className="text-center text-xs font-medium">{entry.target_2027 ?? '—'}</TableCell>
                      <TableCell className="text-center text-xs font-medium">{entry.target_2028 ?? '—'}</TableCell>
                      <TableCell className="text-center text-xs font-medium">{entry.target_2029 ?? '—'}</TableCell>
                      <TableCell className="text-center text-xs font-semibold text-primary">{entry.target_2030 ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
