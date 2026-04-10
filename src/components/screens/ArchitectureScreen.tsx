import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Layers, Database, Globe, Shield, Cloud, Server } from 'lucide-react';
import { PipelineMonitorPanel } from './PipelineMonitorPanel';

const STACK = [
  { category: 'Frontend', items: ['React 18', 'Tailwind CSS', 'Vite', 'TypeScript', 'Recharts', 'Leaflet'], icon: <Globe className="h-5 w-5" /> },
  { category: 'Backend', items: ['Lovable Cloud', 'Edge Functions', 'REST API'], icon: <Server className="h-5 w-5" /> },
  { category: 'Base de données', items: ['PostgreSQL', 'Row-Level Security', 'Realtime'], icon: <Database className="h-5 w-5" /> },
  { category: 'Services', items: ['Authentification', 'Storage', 'Lovable AI', 'D365 Integration'], icon: <Cloud className="h-5 w-5" /> },
  { category: 'Sécurité', items: ['RLS Policies', 'JWT Auth', 'HTTPS', 'CORS'], icon: <Shield className="h-5 w-5" /> },
];

const TABLES_COUNT = 30;
const FUNCTIONS_COUNT = 8;

export function ArchitectureScreen() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Layers className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Architecture Technique</h1>
      </div>

      {/* Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{TABLES_COUNT}+</p>
            <p className="text-xs text-muted-foreground">Tables</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{FUNCTIONS_COUNT}</p>
            <p className="text-xs text-muted-foreground">Edge Functions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">28</p>
            <p className="text-xs text-muted-foreground">Modules</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">60+</p>
            <p className="text-xs text-muted-foreground">Composants</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="stack" className="space-y-4">
        <TabsList>
          <TabsTrigger value="stack">Stack Technique</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline de Données</TabsTrigger>
        </TabsList>

        <TabsContent value="stack" className="space-y-6">
          {/* Stack */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {STACK.map((s) => (
              <Card key={s.category}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <span className="text-primary">{s.icon}</span>
                    {s.category}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {s.items.map((item) => (
                      <Badge key={item} variant="secondary" className="text-xs">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Architecture layers */}
          <h2 className="text-lg font-semibold text-foreground">Diagramme des couches</h2>
          <Card>
            <CardContent className="p-6">
              <div className="space-y-2">
                {[
                  { label: 'Présentation', desc: 'React, Tailwind, Recharts, Leaflet', color: 'bg-primary/10 border-primary/30' },
                  { label: 'API', desc: 'Edge Functions, REST', color: 'bg-ansut-success/10 border-ansut-success/30' },
                  { label: 'Métier', desc: 'Logique, Règles de calcul, Validation', color: 'bg-ansut-warning/10 border-ansut-warning/30' },
                  { label: 'Données', desc: 'PostgreSQL, RLS, Storage', color: 'bg-destructive/10 border-destructive/30' },
                ].map((layer) => (
                  <div key={layer.label} className={`p-4 rounded-lg border ${layer.color} text-center`}>
                    <p className="font-semibold text-sm text-foreground">{layer.label}</p>
                    <p className="text-xs text-muted-foreground">{layer.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pipeline">
          <PipelineMonitorPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
