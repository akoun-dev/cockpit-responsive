import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ClipboardCheck, ChevronDown, ChevronRight } from 'lucide-react';
import { AuditTrailPanel } from '@/components/screens/dashboard/AuditTrailPanel';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

interface Mission {
  id: string;
  title: string;
  scope: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  auditor: string | null;
  findings_count: number | null;
}

interface Recommendation {
  id: string;
  mission_id: string;
  description: string;
  priority: string;
  status: string;
  due_date: string | null;
  responsible: string | null;
}

const STATUS_BADGE: Record<string, string> = {
  planifie: 'bg-muted text-muted-foreground',
  en_cours: 'bg-blue-500/10 text-blue-700',
  termine: 'bg-green-500/10 text-green-700',
  ouverte: 'bg-ansut-orange-light text-ansut-orange',
  fermee: 'bg-green-500/10 text-green-700',
};

const PRIORITY_BADGE: Record<string, string> = {
  haute: 'bg-destructive/10 text-destructive',
  moyenne: 'bg-ansut-orange-light text-ansut-orange',
  basse: 'bg-muted text-muted-foreground',
};

export function AuditScreen() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [mRes, rRes] = await Promise.all([
        supabase.from('audit_missions').select('*').order('start_date', { ascending: false }),
        supabase.from('audit_recommendations').select('*').order('due_date'),
      ]);
      if (mRes.data) setMissions(mRes.data);
      if (rRes.data) setRecommendations(rRes.data);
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
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="audit"
        moduleLabel="Audit & Conformité"
        moduleIcon={<ClipboardCheck className="h-5 w-5 text-primary" />}
        moduleSummary="Missions d'audit, constats et suivi des recommandations"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Missions d'audit
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {missions.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Aucune mission d'audit enregistrée.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>Mission</TableHead>
                  <TableHead className="w-24">Statut</TableHead>
                  <TableHead className="w-24">Début</TableHead>
                  <TableHead className="w-24">Fin</TableHead>
                  <TableHead className="w-24">Auditeur</TableHead>
                  <TableHead className="w-20">Constats</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {missions.map((m) => {
                  const isOpen = expanded === m.id;
                  const recos = recommendations.filter((r) => r.mission_id === m.id);
                  return (
                    <>
                      <TableRow
                        key={m.id}
                        className="cursor-pointer"
                        onClick={() => setExpanded(isOpen ? null : m.id)}
                      >
                        <TableCell>
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </TableCell>
                        <TableCell>
                          <p className="text-sm font-medium">{m.title}</p>
                          {m.scope && <p className="text-xs text-muted-foreground">{m.scope}</p>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={STATUS_BADGE[m.status] ?? ''}>{m.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{m.start_date ?? '—'}</TableCell>
                        <TableCell className="text-xs">{m.end_date ?? '—'}</TableCell>
                        <TableCell className="text-xs">{m.auditor ?? '—'}</TableCell>
                        <TableCell className="text-center text-sm font-medium">{m.findings_count ?? 0}</TableCell>
                      </TableRow>
                      {isOpen && recos.length > 0 && (
                        <TableRow key={`${m.id}-recos`}>
                          <TableCell colSpan={7} className="bg-muted/30 px-8 py-3">
                            <p className="text-xs font-semibold mb-2 text-muted-foreground">Recommandations</p>
                            <div className="space-y-2">
                              {recos.map((r) => (
                                <div key={r.id} className="flex items-start justify-between gap-3 rounded border bg-card p-2">
                                  <p className="text-xs flex-1">{r.description}</p>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <Badge variant="outline" className={`text-xs ${PRIORITY_BADGE[r.priority] ?? ''}`}>
                                      {r.priority}
                                    </Badge>
                                    <Badge variant="secondary" className={`text-xs ${STATUS_BADGE[r.status] ?? ''}`}>
                                      {r.status}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {/* Piste d'audit automatique */}
      <AuditTrailPanel />
    </div>
  );
}
