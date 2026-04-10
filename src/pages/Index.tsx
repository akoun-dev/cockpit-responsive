import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BarChart3, Shield, Users, Wallet, ArrowRight, Activity, MapPin, TrendingUp } from 'lucide-react';
import logoAnsut from '@/assets/logo-ansut.jpg';
import { cn } from '@/lib/utils';

/* ── Feature cards data ─────────────────────────── */
const features = [
  {
    icon: BarChart3,
    title: 'Pilotage Stratégique',
    description: 'Suivi en temps réel des objectifs stratégiques 2026-2030, KPIs et plan de travail annuel.',
    accent: 'from-primary/20 to-primary/5',
    iconBg: 'bg-primary/10 text-primary',
  },
  {
    icon: Wallet,
    title: 'Finance & Budget',
    description: 'Exécution budgétaire, processus P2P, rapprochement comptable et analyse financière.',
    accent: 'from-secondary/20 to-secondary/5',
    iconBg: 'bg-secondary/10 text-secondary',
  },
  {
    icon: Users,
    title: 'Ressources Humaines',
    description: 'Organigramme, effectifs, formations, performance et annuaire du personnel.',
    accent: 'from-accent/20 to-accent/5',
    iconBg: 'bg-accent/10 text-accent',
  },
  {
    icon: Shield,
    title: 'Gouvernance & Risques',
    description: 'Registre des risques, conformité réglementaire, audit interne et calendrier de gouvernance.',
    accent: 'from-ansut-success/20 to-ansut-success/5',
    iconBg: 'bg-ansut-success/10 text-ansut-success',
  },
];

/* ── Animated counter stats ─────────────────────── */
const stats = [
  { icon: TrendingUp, label: 'Projets actifs', value: 12, suffix: '' },
  { icon: MapPin, label: 'Sites déployés', value: 120, suffix: '+' },
  { icon: Activity, label: 'Exécution budget', value: 98, suffix: '%' },
  { icon: Users, label: 'Collaborateurs', value: 113, suffix: '' },
];

function useCountUp(target: number, duration = 1200, trigger = false) {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number>();
  useEffect(() => {
    if (!trigger) return;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [target, duration, trigger]);
  return count;
}

/* ── Main component ─────────────────────────────── */
const Index = () => {
  const navigate = useNavigate();
  const statsRef = useRef<HTMLDivElement>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    if (!statsRef.current) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setStatsVisible(true); obs.disconnect(); } },
      { threshold: 0.3 }
    );
    obs.observe(statsRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden">
      {/* ── Navbar ─────────────────────────────── */}
      <nav className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <img src={logoAnsut} alt="Logo ANSUT" className="h-9 w-auto rounded-md" />
            <span className="hidden sm:inline text-sm font-semibold text-foreground tracking-tight">ANSUT</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
            Se connecter
          </Button>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────── */}
      <section className="relative isolate flex flex-col items-center justify-center px-6 py-24 md:py-32 text-center">
        {/* decorative blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -top-32 -left-32 h-[420px] w-[420px] rounded-full bg-primary/8 blur-[100px]" />
          <div className="absolute -bottom-24 -right-24 h-[360px] w-[360px] rounded-full bg-secondary/8 blur-[100px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-accent/5 blur-[120px]" />
        </div>



        <div className="relative z-10 flex flex-col items-center">
          {/* badge */}
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-dot" />
            Plateforme Décisionnelle Intégrée
          </span>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-foreground tracking-tight leading-[1.1] mb-5 max-w-3xl">
            Cockpit de Pilotage{' '}
            <span className="bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
              ANSUT
            </span>
          </h1>

          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mb-10 leading-relaxed">
            Consolidez vos données stratégiques, financières et opérationnelles de l'ANSUT en un tableau de bord unifié propulsé par l'IA.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button size="lg" className="text-base px-8 py-6 gap-2 shadow-lg shadow-primary/20" onClick={() => navigate('/login')}>
              Accéder au tableau de bord
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" className="text-base px-8 py-6" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
              Découvrir les modules
            </Button>
          </div>
        </div>

        {/* ── Stats counters ──────────────────── */}
        <div
          ref={statsRef}
          className="relative z-10 mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-10 w-full max-w-3xl"
        >
          {stats.map((s, i) => (
            <StatCounter key={s.label} {...s} visible={statsVisible} delay={i * 150} />
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────── */}
      <section id="features" className="px-6 pb-20 pt-8 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <div
              key={f.title}
              className={cn(
                'group relative rounded-2xl border border-border/40 bg-card/60 backdrop-blur-md p-6 flex flex-col gap-4',
                'hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300',
                'animate-fade-in'
              )}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              {/* gradient top edge */}
              <div className={cn('absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r', f.accent)} />
              <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', f.iconBg)}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-foreground text-[15px]">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ─────────────────────────────── */}
      <footer className="mt-auto border-t border-border/60">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src={logoAnsut} alt="ANSUT" className="h-6 w-auto rounded" />
            <span className="text-xs text-muted-foreground">
              ANSUT — Agence Nationale du Service Universel des Télécommunications · Côte d'Ivoire
            </span>
          </div>
          <p className="text-xs text-muted-foreground/60">
            Confidentiel — Usage interne © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
};

/* ── Stat counter sub-component ─────────────────── */
function StatCounter({ icon: Icon, label, value, suffix, visible, delay }: {
  icon: React.ElementType; label: string; value: number; suffix: string; visible: boolean; delay: number;
}) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(t);
  }, [visible, delay]);
  const display = useCountUp(value, 1200, started);

  return (
    <div className="flex flex-col items-center gap-1.5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-1">
        <Icon className="h-4.5 w-4.5" />
      </div>
      <span className="text-2xl md:text-3xl font-bold text-foreground tabular-nums">
        {display}{suffix}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export default Index;
