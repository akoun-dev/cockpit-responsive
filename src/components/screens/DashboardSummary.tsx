import { FolderKanban, ShieldAlert, Target, Wallet } from 'lucide-react';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useAppStore } from '@/stores/useAppStore';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtitle: string;
  status: 'green' | 'orange' | 'red' | 'neutral';
  targetScreen: ScreenId;
  gradient: string;
}

function StatCard({ icon, label, value, subtitle, status, targetScreen, gradient }: StatCardProps) {
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);

  return (
    <div
      onClick={() => setActiveScreen(targetScreen)}
      className="cursor-pointer rounded-xl p-5 transition-all hover:shadow-lg hover:-translate-y-0.5 text-white relative overflow-hidden"
      style={{ background: gradient }}
    >
      {/* Subtle pattern overlay */}
      <div className="absolute inset-0 opacity-[0.04]" style={{
        backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }} />
      <div className="relative flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-white/80">{label}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          <p className="text-xs text-white/60">{subtitle}</p>
        </div>
        <div className="rounded-lg p-2.5 bg-white/15 backdrop-blur-sm">
          {icon}
        </div>
      </div>
      <div className="relative mt-3 h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            status === 'green' && 'bg-blue-300',
            status === 'orange' && 'bg-slate-300',
            status === 'red' && 'bg-red-300',
            status === 'neutral' && 'bg-white/50',
          )}
          style={{
            width: status === 'neutral' ? '50%' : status === 'green' ? '85%' : status === 'orange' ? '60%' : '30%',
          }}
        />
      </div>
    </div>
  );
}

export function DashboardSummary() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  const budgetStatus = stats.budgetExecution >= 80 ? 'green' : stats.budgetExecution >= 50 ? 'orange' : 'red';
  const risqueStatus = stats.risquesCritiques === 0 ? 'green' : stats.risquesCritiques <= 3 ? 'orange' : 'red';
  const ptaStatus = stats.ptaAvancement >= 70 ? 'green' : stats.ptaAvancement >= 40 ? 'orange' : 'red';

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        icon={<FolderKanban className="h-5 w-5 text-white" />}
        label="Projets"
        value={String(stats.projectsTotal)}
        subtitle={`${stats.projectsEnCours} en cours`}
        status="neutral"
        targetScreen="projets"
        gradient="linear-gradient(135deg, #003366, #0059a5)"
      />
      <StatCard
        icon={<ShieldAlert className="h-5 w-5 text-white" />}
        label="Risques critiques"
        value={String(stats.risquesCritiques)}
        subtitle={`sur ${stats.risquesTotal} risques`}
        status={risqueStatus}
        targetScreen="risque"
        gradient="linear-gradient(135deg, #8b4513, #c06014)"
      />
      <StatCard
        icon={<Target className="h-5 w-5 text-white" />}
        label="Objectifs PTA"
        value={String(stats.ptaObjectifs)}
        subtitle={`${stats.ptaAvancement.toFixed(1)} % d'avancement`}
        status={ptaStatus}
        targetScreen="pta"
        gradient="linear-gradient(135deg, #003366, #004080)"
      />
      <StatCard
        icon={<Wallet className="h-5 w-5 text-white" />}
        label="Exécution budget"
        value={`${stats.budgetExecution.toFixed(1)} %`}
        subtitle="taux global"
        status={budgetStatus}
        targetScreen="finance"
        gradient="linear-gradient(135deg, #1a3a5c, #2874a6)"
      />
    </div>
  );
}
