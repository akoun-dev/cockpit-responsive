import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Upload, FileSpreadsheet, Check, Database, Loader2, Shield, Compass, Target, AlertTriangle, Users, Milestone, ShoppingCart } from 'lucide-react';
import * as XLSX from 'xlsx';

import projectsData from '@/data/projects_data.json';
import budgetData from '@/data/budget-2026-data.json';

interface ParsedRow {
  screen: string;
  category: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  value_text: string | null;
  unit: string;
  target_num: number | null;
  period_year: number;
  period_quarter: number | null;
  period_month: number | null;
  direction: string | null;
  status: string;
}

const REQUIRED_COLS = ['screen', 'category', 'kpi_code', 'kpi_label', 'period_year'];

type SeedAction = 'projects' | 'budget' | 'axes' | 'governance' | 'pta' | 'risks' | 'employees' | 'milestones' | 'p2p_dsis' | 'p2p_dsis' | 'all';

export function DataImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loadingActions, setLoadingActions] = useState<Record<string, boolean>>({});

  const ALLOWED_EXTENSIONS = ['.json', '.xlsx', '.xls', '.csv'];
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Fichier trop volumineux (max 10 MB)');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    // Validate extension
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast.error(`Extension non autorisée. Formats acceptés : ${ALLOWED_EXTENSIONS.join(', ')}`);
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      const wb = XLSX.read(data, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

      const cols = Object.keys(json[0] ?? {});
      const missing = REQUIRED_COLS.filter((c) => !cols.includes(c));
      if (missing.length > 0) {
        toast.error(`Colonnes manquantes : ${missing.join(', ')}`);
        return;
      }

      const parsed: ParsedRow[] = json.map((r) => ({
        screen: String(r.screen ?? ''),
        category: String(r.category ?? ''),
        kpi_code: String(r.kpi_code ?? ''),
        kpi_label: String(r.kpi_label ?? ''),
        value_num: r.value_num != null ? Number(r.value_num) : null,
        value_text: r.value_text != null ? String(r.value_text) : null,
        unit: String(r.unit ?? ''),
        target_num: r.target_num != null ? Number(r.target_num) : null,
        period_year: Number(r.period_year ?? new Date().getFullYear()),
        period_quarter: r.period_quarter != null ? Number(r.period_quarter) : null,
        period_month: r.period_month != null ? Number(r.period_month) : null,
        direction: r.direction != null ? String(r.direction) : null,
        status: String(r.status ?? 'neutral'),
      }));

      setRows(parsed);
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    setImporting(true);

    const chunkSize = 100;
    let errorCount = 0;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await supabase.from('kpi_values').upsert(
        chunk.map((r) => ({
          screen: r.screen, category: r.category, kpi_code: r.kpi_code, kpi_label: r.kpi_label,
          value_num: r.value_num, value_text: r.value_text, unit: r.unit, target_num: r.target_num,
          period_year: r.period_year, period_quarter: r.period_quarter, period_month: r.period_month,
          direction: r.direction, status: r.status,
        })),
        { onConflict: 'id' }
      );
      if (error) errorCount++;
    }

    setImporting(false);
    if (errorCount > 0) {
      toast.error(`Import partiel : ${errorCount} erreur(s) rencontrée(s).`);
    } else {
      toast.success(`${rows.length} lignes importées.`);
      setRows([]);
      setFileName(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const callSeedFunction = async (action: SeedAction) => {
    setLoadingActions(prev => ({ ...prev, [action]: true }));

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) {
        toast.error('Vous devez être connecté.');
        setLoadingActions(prev => ({ ...prev, [action]: false }));
        return;
      }

      const payload: Record<string, unknown> = { action };

      if (action === 'projects' || action === 'all') {
        payload.projects = projectsData;
      }
      if (action === 'budget' || action === 'all') {
        const bd = budgetData as Record<string, unknown>;
        payload.budgetLines = bd.budgetLines ?? [];
        payload.directionBudgets = bd.directionBudgets ?? [];
        payload.totalBudget = bd.totalBudget ?? 0;
      }

      const { data, error } = await supabase.functions.invoke('seed-real-data', { body: payload });

      if (error) {
        toast.error(error.message);
      } else {
        const r = data?.results || {};
        const parts: string[] = [];
        if (r.axes) parts.push(`${r.axes.inserted} axes`);
        if (r.projects) parts.push(`${r.projects.inserted} projets`);
        if (r.budgetLines) parts.push(`${r.budgetLines.inserted} lignes budget`);
        if (r.directionBudgets) parts.push(`${r.directionBudgets.inserted} directions`);
        if (r.kpis) parts.push(`${r.kpis.inserted} KPIs finance`);
        if (r.ratios) parts.push(`${r.ratios.inserted} ratios`);
        if (r.calendar) parts.push(`${r.calendar.inserted} événements`);
        if (r.p2p) parts.push(`${r.p2p.inserted} processus P2P`);
        if (r.slaAlerts) parts.push(`${r.slaAlerts.inserted} alertes SLA`);
        if (r.ptaObjectives) parts.push(`${r.ptaObjectives.inserted} objectifs PTA`);
        if (r.ptaActivities) parts.push(`${r.ptaActivities.inserted} activités PTA`);
        if (r.risks) parts.push(`${r.risks.inserted} risques`);
        if (r.riskIndicators) parts.push(`${r.riskIndicators.inserted} indicateurs DMR`);
        if (r.riskActions) parts.push(`${r.riskActions.inserted} actions risques`);
        if (r.employees) parts.push(`${r.employees.inserted} employés`);
        if (r.milestones) parts.push(`${r.milestones.inserted} jalons`);
        if (r.p2pDsis) parts.push(`${r.p2pDsis.inserted} EB DSIS`);
        toast.success(parts.join(', ') || 'Données importées.');
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur inconnue');
    }

    setLoadingActions(prev => ({ ...prev, [action]: false }));
  };

  const isAnyLoading = Object.values(loadingActions).some(Boolean);

  const seedButtons: { action: SeedAction; label: string; icon: React.ReactNode; variant?: 'outline' | 'default' }[] = [
    { action: 'axes', label: 'Importer 4 axes stratégiques', icon: <Compass className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'projects', label: 'Importer 113 projets', icon: <Upload className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'budget', label: 'Importer budget 2026', icon: <Upload className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'governance', label: 'Importer gouvernance', icon: <Shield className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'pta', label: 'Importer PTA (15 obj + 12 act)', icon: <Target className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'risks', label: 'Importer 91 risques', icon: <AlertTriangle className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'employees', label: 'Importer 127 employés', icon: <Users className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'milestones', label: 'Importer jalons projets (45)', icon: <Milestone className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'p2p_dsis', label: 'Importer 126 EB DSIS', icon: <ShoppingCart className="mr-2 h-4 w-4" />, variant: 'outline' },
    { action: 'all', label: 'Tout importer', icon: <Database className="mr-2 h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            Données réelles ANSUT
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Injectez les données réelles : <strong>4 axes</strong>, <strong>113 projets</strong>, <strong>budget 2026</strong> (226 Mds FCFA), <strong>gouvernance</strong>, <strong>15 objectifs PTA</strong>, <strong>91 risques</strong>, <strong>127 employés</strong>, <strong>~210 jalons projets</strong>.
          </p>
          <div className="flex flex-wrap gap-3">
            {seedButtons.map(({ action, label, icon, variant }) => (
              <Button key={action} variant={variant || 'default'} onClick={() => callSeedFunction(action)} disabled={isAnyLoading}>
                {loadingActions[action] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : icon}
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Import de données (Excel / CSV)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Colonnes requises : <code className="bg-muted px-1 rounded">screen, category, kpi_code, kpi_label, period_year</code>.
          </p>
          <div className="flex items-center gap-3">
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFile}
              className="text-xs file:mr-2 file:rounded file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-medium" />
            {fileName && <span className="text-xs text-muted-foreground">{fileName}</span>}
          </div>
          {rows.length > 0 && (
            <>
              <div className="max-h-64 overflow-auto rounded border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Écran</TableHead><TableHead>Catégorie</TableHead>
                      <TableHead>Code KPI</TableHead><TableHead>Libellé</TableHead>
                      <TableHead>Valeur</TableHead><TableHead>Année</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 20).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs">{r.screen}</TableCell>
                        <TableCell className="text-xs">{r.category}</TableCell>
                        <TableCell className="text-xs font-medium">{r.kpi_code}</TableCell>
                        <TableCell className="text-xs">{r.kpi_label}</TableCell>
                        <TableCell className="text-xs">{r.value_num ?? r.value_text ?? '—'}</TableCell>
                        <TableCell className="text-xs">{r.period_year}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {rows.length > 20 && <p className="text-xs text-muted-foreground">… et {rows.length - 20} lignes de plus.</p>}
              <Button onClick={handleImport} disabled={importing}>
                {importing ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent mr-2" /> : <Check className="mr-2 h-4 w-4" />}
                Importer {rows.length} lignes
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
