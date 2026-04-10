import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, AlertTriangle, TrendingUp, TrendingDown, Globe, Landmark, Users, Cpu, Leaf, Scale } from 'lucide-react';

interface SwotEntry { id: string; category: string; content: string; display_order: number; }
interface PestelEntry { id: string; category: string; content: string; display_order: number; }

const SWOT_CONFIG: Record<string, { label: string; icon: typeof Shield; bg: string; border: string; text: string }> = {
  force: { label: 'Forces', icon: Shield, bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-700' },
  faiblesse: { label: 'Faiblesses', icon: AlertTriangle, bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-700' },
  opportunite: { label: 'Opportunités', icon: TrendingUp, bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-700' },
  menace: { label: 'Menaces', icon: TrendingDown, bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-700' },
};

const PESTEL_CONFIG: Record<string, { label: string; icon: typeof Globe; color: string }> = {
  politique: { label: 'Politique', icon: Landmark, color: 'text-blue-600' },
  economique: { label: 'Économique', icon: TrendingUp, color: 'text-green-600' },
  sociologique: { label: 'Sociologique', icon: Users, color: 'text-purple-600' },
  technologique: { label: 'Technologique', icon: Cpu, color: 'text-cyan-600' },
  ecologique: { label: 'Écologique', icon: Leaf, color: 'text-emerald-600' },
  legal: { label: 'Légal', icon: Scale, color: 'text-orange-600' },
};

export function SwotPestelTab() {
  const [swot, setSwot] = useState<SwotEntry[]>([]);
  const [pestel, setPestel] = useState<PestelEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [s, p] = await Promise.all([
        supabase.from('swot_entries').select('*').order('display_order'),
        supabase.from('pestel_entries').select('*').order('display_order'),
      ]);
      if (s.data) setSwot(s.data as SwotEntry[]);
      if (p.data) setPestel(p.data as PestelEntry[]);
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

  return (
    <Tabs defaultValue="swot" className="space-y-4">
      <TabsList>
        <TabsTrigger value="swot">Matrice SWOT</TabsTrigger>
        <TabsTrigger value="pestel">Analyse PESTEL</TabsTrigger>
      </TabsList>

      <TabsContent value="swot">
        <div className="grid gap-4 md:grid-cols-2">
          {(['force', 'faiblesse', 'opportunite', 'menace'] as const).map((cat) => {
            const config = SWOT_CONFIG[cat];
            const items = swot.filter((s) => s.category === cat);
            const Icon = config.icon;
            return (
              <Card key={cat} className={`border ${config.border}`}>
                <CardHeader className={`pb-3 ${config.bg} rounded-t-lg`}>
                  <CardTitle className={`flex items-center gap-2 text-base ${config.text}`}>
                    <Icon className="h-5 w-5" />
                    {config.label}
                    <Badge variant="outline" className="ml-auto text-xs">{items.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-3 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 text-sm">
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${config.bg.replace('/10', '/60')}`} />
                      <span className="text-foreground">{item.content}</span>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <p className="text-sm text-muted-foreground">Aucune entrée.</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </TabsContent>

      <TabsContent value="pestel">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Object.entries(PESTEL_CONFIG).map(([cat, config]) => {
            const items = pestel.filter((p) => p.category === cat);
            const Icon = config.icon;
            return (
              <Card key={cat} className="border">
                <CardHeader className="pb-3">
                  <CardTitle className={`flex items-center gap-2 text-sm font-semibold ${config.color}`}>
                    <Icon className="h-4 w-4" />
                    {config.label}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-start gap-2 text-xs">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/40" />
                      <span className="text-foreground">{item.content}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </TabsContent>
    </Tabs>
  );
}
