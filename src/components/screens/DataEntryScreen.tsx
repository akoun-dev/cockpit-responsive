import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Save, Loader2, CheckCircle2, FileEdit } from 'lucide-react';
import { toast } from 'sonner';

/* ── Direction → screens mapping ─────────────────────── */
const DIRECTION_SCREENS: Record<string, string[]> = {
  DFC: ['finance', 'gouvernance'],
  DRHC: ['rh'],
  DDIR: ['operationnel', 'cartographie'],
  DSIS: ['operationnel'],
  DJMG: ['gouvernance', 'processus_p2p'],
  PMO: ['projets', 'pta'],
  DDG: ['accueil', 'gouvernance'],
};

const ALL_SCREENS = ['finance', 'rh', 'operationnel', 'cartographie', 'gouvernance', 'processus_p2p', 'projets', 'pta', 'accueil', 'risque'];

const SCREEN_LABELS: Record<string, string> = {
  finance: 'Finance & Budget',
  rh: 'Ressources Humaines',
  operationnel: 'Opérationnel',
  cartographie: 'Cartographie',
  gouvernance: 'Gouvernance',
  processus_p2p: 'P2P / Achats',
  projets: 'Projets',
  pta: 'PTA',
  accueil: 'Général',
  risque: 'Risques',
};

const STATUS_OPTIONS = [
  { value: 'green', label: '🟢 Vert', color: 'bg-green-500' },
  { value: 'orange', label: '🟠 Orange', color: 'bg-orange-500' },
  { value: 'red', label: '🔴 Rouge', color: 'bg-red-500' },
  { value: 'neutral', label: '⚪ Neutre', color: 'bg-gray-400' },
];

interface KpiRow {
  id: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  value_text: string | null;
  target_num: number | null;
  unit: string;
  status: string;
  screen: string;
  category: string;
  direction: string | null;
  period_year: number;
  period_quarter: number | null;
  notes: string | null;
}

interface EditedValues {
  value_num?: number | null;
  value_text?: string | null;
  status?: string;
  notes?: string | null;
}

export function DataEntryScreen() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'pmo' || user?.role === 'dg';
  const userDirection = user?.direction ?? null;

  const allowedScreens = useMemo(() => {
    if (isAdmin) return ALL_SCREENS;
    if (userDirection && DIRECTION_SCREENS[userDirection]) return DIRECTION_SCREENS[userDirection];
    return [];
  }, [isAdmin, userDirection]);

  const [year, setYear] = useState(2026);
  const [quarter, setQuarter] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState(allowedScreens[0] ?? 'finance');
  const [kpis, setKpis] = useState<KpiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [edits, setEdits] = useState<Record<string, EditedValues>>({});

  // Fetch KPIs for allowed screens
  useEffect(() => {
    const fetchKpis = async () => {
      setLoading(true);
      let query = supabase
        .from('kpi_values')
        .select('*')
        .eq('period_year', year)
        .in('screen', allowedScreens)
        .order('category')
        .order('kpi_code');

      if (quarter) query = query.eq('period_quarter', quarter);
      if (!isAdmin && userDirection) query = query.eq('direction', userDirection);

      const { data, error } = await query;
      if (error) {
        toast.error('Erreur de chargement des KPIs');
        console.error(error);
      }
      setKpis((data as KpiRow[]) ?? []);
      setEdits({});
      setLoading(false);
    };
    if (allowedScreens.length > 0) fetchKpis();
  }, [year, quarter, allowedScreens, isAdmin, userDirection]);

  const filteredKpis = useMemo(
    () => kpis.filter((k) => k.screen === activeTab),
    [kpis, activeTab]
  );

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, KpiRow[]> = {};
    for (const k of filteredKpis) {
      (groups[k.category] ??= []).push(k);
    }
    return groups;
  }, [filteredKpis]);

  const handleEdit = useCallback((id: string, field: keyof EditedValues, value: unknown) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  }, []);

  const dirtyCount = Object.keys(edits).length;

  const handleSaveAll = async () => {
    if (dirtyCount === 0) return;
    setSaving(true);

    const updates = Object.entries(edits).map(([id, changes]) => {
      const original = kpis.find((k) => k.id === id);
      return {
        id,
        ...changes,
        value_num: changes.value_num !== undefined ? changes.value_num : original?.value_num,
        status: changes.status ?? original?.status,
        updated_by: user?.id,
      };
    });

    let errorCount = 0;
    for (const upd of updates) {
      const { error } = await supabase
        .from('kpi_values')
        .update({
          value_num: upd.value_num,
          value_text: upd.value_text,
          status: upd.status,
          notes: upd.notes,
          updated_by: upd.updated_by,
        })
        .eq('id', upd.id);
      if (error) {
        console.error(error);
        errorCount++;
      }
    }

    if (errorCount === 0) {
      toast.success(`${updates.length} KPI(s) mis à jour avec succès`);
      // Refresh
      setEdits({});
      const { data } = await supabase
        .from('kpi_values')
        .select('*')
        .eq('period_year', year)
        .in('screen', allowedScreens)
        .order('category')
        .order('kpi_code');
      setKpis((data as KpiRow[]) ?? []);
    } else {
      toast.error(`${errorCount} erreur(s) lors de la sauvegarde`);
    }
    setSaving(false);
  };

  if (allowedScreens.length === 0) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <FileEdit className="mx-auto h-12 w-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">Aucun formulaire disponible</p>
        <p className="text-sm">Votre profil n'est rattaché à aucune direction. Contactez l'administrateur.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <FileEdit className="h-5 w-5 text-primary" />
            Saisie de Données
            {userDirection && !isAdmin && (
              <Badge variant="outline" className="ml-2">{userDirection}</Badge>
            )}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin
              ? 'Vue administrateur — toutes les directions'
              : `Formulaires de saisie pour la direction ${userDirection}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[2024, 2025, 2026].map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={quarter ? String(quarter) : 'all'} onValueChange={(v) => setQuarter(v === 'all' ? null : Number(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              {[1, 2, 3, 4].map((q) => (
                <SelectItem key={q} value={String(q)}>T{q}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button onClick={handleSaveAll} disabled={dirtyCount === 0 || saving} size="sm">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
            Enregistrer {dirtyCount > 0 && `(${dirtyCount})`}
          </Button>
        </div>
      </div>

      {/* Tabs by screen */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex-wrap h-auto gap-1">
          {allowedScreens.map((s) => (
            <TabsTrigger key={s} value={s} className="text-xs">
              {SCREEN_LABELS[s] ?? s}
            </TabsTrigger>
          ))}
        </TabsList>

        {allowedScreens.map((screen) => (
          <TabsContent key={screen} value={screen}>
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : Object.keys(groupedByCategory).length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  Aucun KPI trouvé pour cette période et ce module.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedByCategory).map(([category, items]) => (
                  <Card key={category}>
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                        {category}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {items.map((kpi) => {
                        const edited = edits[kpi.id];
                        const currentValue = edited?.value_num !== undefined ? edited.value_num : kpi.value_num;
                        const currentStatus = edited?.status ?? kpi.status;
                        const isDirty = !!edited;

                        return (
                          <div
                            key={kpi.id}
                            className={`rounded-lg border p-3 transition-colors ${
                              isDirty ? 'border-primary/50 bg-primary/5' : 'border-border'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-mono text-muted-foreground">{kpi.kpi_code}</span>
                                  {isDirty && <CheckCircle2 className="h-3 w-3 text-primary" />}
                                </div>
                                <p className="text-sm font-medium text-foreground truncate">{kpi.kpi_label}</p>
                                {kpi.target_num !== null && (
                                  <p className="text-xs text-muted-foreground">
                                    Cible : {kpi.target_num?.toLocaleString('fr-CI')} {kpi.unit}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="w-28">
                                  <Label className="text-xs text-muted-foreground">Valeur</Label>
                                  <div className="flex items-center gap-1">
                                    <Input
                                      type="number"
                                      className="h-8 text-sm"
                                      value={currentValue ?? ''}
                                      onChange={(e) =>
                                        handleEdit(
                                          kpi.id,
                                          'value_num',
                                          e.target.value === '' ? null : Number(e.target.value)
                                        )
                                      }
                                    />
                                    <span className="text-xs text-muted-foreground whitespace-nowrap">{kpi.unit}</span>
                                  </div>
                                </div>

                                <div className="w-32">
                                  <Label className="text-xs text-muted-foreground">Statut</Label>
                                  <Select
                                    value={currentStatus}
                                    onValueChange={(v) => handleEdit(kpi.id, 'status', v)}
                                  >
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {STATUS_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

export default DataEntryScreen;
