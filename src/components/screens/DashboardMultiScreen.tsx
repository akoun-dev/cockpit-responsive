import { useKpiData } from '@/hooks/useKpiData';
import { useAppStore } from '@/stores/useAppStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { SkeletonKpi } from '@/components/kpi';
import type { ScreenId } from '@/types';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { LayoutDashboard } from 'lucide-react';

const DOMAINS: { screen: ScreenId; label: string; color: string }[] = [
  { screen: 'gouvernance', label: 'Gouvernance', color: 'bg-purple-500' },
  { screen: 'finance', label: 'Finance', color: 'bg-blue-500' },
  { screen: 'operationnel', label: 'Opérationnel', color: 'bg-green-500' },
  { screen: 'rh', label: 'Ressources Humaines', color: 'bg-primary' },
  { screen: 'risque', label: 'Risques', color: 'bg-destructive' },
  { screen: 'pta', label: 'Plan de Travail Annuel', color: 'bg-teal-500' },
];

export function DashboardMultiScreen() {
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="dashboard_multi"
        moduleLabel="Dashboard Multi-Domaines"
        moduleIcon={<LayoutDashboard className="h-5 w-5 text-primary" />}
        moduleSummary="Vue transversale de tous les domaines fonctionnels"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DOMAINS.map((domain) => (
          <DomainCard
            key={domain.screen}
            screen={domain.screen}
            label={domain.label}
            color={domain.color}
            onClick={() => setActiveScreen(domain.screen)}
          />
        ))}
      </div>
    </div>
  );
}

function DomainCard({ screen, label, color, onClick }: { screen: ScreenId; label: string; color: string; onClick: () => void }) {
  const { data, isLoading } = useKpiData({ screen });
  
  if (isLoading) return <SkeletonKpi variant="card" />;

  const greenCount = data.filter((d) => d.status === 'green').length;
  const total = data.length;
  const score = total > 0 ? Math.round((greenCount / total) * 100) : 0;

  return (
    <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={onClick}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">{label}</CardTitle>
          <div className={`h-3 w-3 rounded-full ${color}`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{score}%</span>
            <span className="text-xs text-muted-foreground">conformité</span>
          </div>
          <Progress value={score} className="h-2" />
          <div className="flex gap-2 text-xs text-muted-foreground">
            <span>{total} indicateurs</span>
            <span>·</span>
            <Badge variant={score >= 70 ? 'default' : score >= 50 ? 'secondary' : 'destructive'} className="text-xs">
              {score >= 70 ? 'Bon' : score >= 50 ? 'Moyen' : 'Critique'}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
