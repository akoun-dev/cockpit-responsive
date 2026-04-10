import { Card, CardContent } from '@/components/ui/card';
import { FolderKanban, Banknote, TrendingUp, AlertTriangle, Clock } from 'lucide-react';

interface ProjectStats {
  total: number;
  budgetTotal: number;
  avgProgress: number;
  enRetard: number;
  critiques: number;
}

function fmt(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Mrd`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(0)} M`;
  return n.toLocaleString('fr-FR');
}

export function ProjectStatsBar({ stats }: { stats: ProjectStats }) {
  const items = [
    { label: 'Projets', value: stats.total.toString(), icon: FolderKanban, color: 'text-primary' },
    { label: 'Budget total', value: `${fmt(stats.budgetTotal)} FCFA`, icon: Banknote, color: 'text-emerald-600' },
    { label: 'Avancement moyen', value: `${stats.avgProgress}%`, icon: TrendingUp, color: 'text-blue-600' },
    { label: 'En retard', value: stats.enRetard.toString(), icon: Clock, color: 'text-amber-600' },
    { label: 'Critiques', value: stats.critiques.toString(), icon: AlertTriangle, color: 'text-destructive' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="border-border/50">
          <CardContent className="p-3 flex items-center gap-3">
            <item.icon className={`h-5 w-5 ${item.color} shrink-0`} />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground truncate">{item.label}</p>
              <p className="text-sm font-bold text-foreground">{item.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
