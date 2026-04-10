import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from '@/components/ui/table';
import { CheckCircle2, XCircle, Search } from 'lucide-react';

// ── CDC reference: 130 KPIs mapped to actual DB codes ──
const CDC_KPIS: { code: string; label: string; screen: string; category: string }[] = [
  // ═══ Accueil (10) ═══
  { code: 'FIN_01', label: 'Taux exécution budgétaire', screen: 'accueil', category: 'Finance' },
  { code: 'GOV_11', label: 'Réunions CA tenues', screen: 'accueil', category: 'Gouvernance' },
  { code: 'GOV_15', label: 'Taux exécution marchés publics', screen: 'accueil', category: 'Gouvernance' },
  { code: 'OPE_01', label: 'Km fibre déployée', screen: 'accueil', category: 'Opérationnel' },
  { code: 'OPE_03', label: 'Localités connectées', screen: 'accueil', category: 'Opérationnel' },
  { code: 'PTA_04', label: 'Taux exécution PTA global', screen: 'accueil', category: 'PTA' },
  { code: 'PTA_07', label: 'Taux exécution budget PTA', screen: 'accueil', category: 'PTA' },
  { code: 'RH_06', label: 'Taux formation exécuté', screen: 'accueil', category: 'RH' },
  { code: 'RIS_01', label: 'Risque stratégique global', screen: 'accueil', category: 'Risque' },
  { code: 'RIS_04', label: 'Risque financier global', screen: 'accueil', category: 'Risque' },

  // ═══ Gouvernance (20) ═══
  { code: 'GOV_01', label: 'Date dernier reporting ARTCI', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_02', label: 'Délai transmission états financiers DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_03', label: 'Date dernier reporting Tutelle', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_04', label: 'Délai transmission projet budget DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_05', label: 'Délai exécution budgétaire trimestrielle CA', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_06', label: 'Délai exécution budgétaire trimestrielle DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_07', label: 'Délai transmission rapport aux CAC', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_08', label: 'Délai publication états financiers JAL', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_09', label: 'Taux transmission informations trimestrielles', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_10', label: 'AG tenue dans les délais', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_11', label: 'Réunions CA tenues', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_12', label: 'Marchés attribués', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_13', label: 'Proportion personnes formées éthique', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_14', label: 'Proportion personnes sanctionnées', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_15', label: 'Taux exécution marchés', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_16', label: 'Taux marchés conformes au Code MP', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_17', label: 'Proportion dons / CA', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_18', label: 'Dons cumulés', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_19', label: 'Honoraires juridiques', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_20', label: 'Honoraires conseil', screen: 'gouvernance', category: 'Dons & Honoraires' },

  // ═══ Finance (12) ═══
  { code: 'FIN_01', label: 'Taux exécution budget recettes', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_02', label: 'Taux exécution budget dépenses', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_03', label: 'Évolution CA trimestriel', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_04', label: 'EBE (Excédent Brut Exploitation)', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_05', label: 'Rentabilité nette', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_06', label: 'Charges exploitation / EBE', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_07', label: 'Redevance perçue', screen: 'finance', category: 'Ressources spécifiques' },
  { code: 'FIN_08', label: 'Revenus Backbone', screen: 'finance', category: 'Ressources spécifiques' },
  { code: 'FIN_09', label: 'Endettement total', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_10', label: 'Ratio dette / fonds propres', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_11', label: 'Ratio indépendance financière', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_12', label: 'Capacité d\'endettement', screen: 'finance', category: 'Endettement' },

  // ═══ RH (12 + extras) ═══
  { code: 'RH_01', label: 'Effectif total', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_02', label: 'Taux féminisation', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_03', label: 'Âge moyen', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_04', label: 'Taux atteinte objectifs', screen: 'rh', category: 'Performance' },
  { code: 'RH_05', label: 'Taux absentéisme', screen: 'rh', category: 'Performance' },
  { code: 'RH_06', label: 'Taux plan formation exécuté', screen: 'rh', category: 'Développement compétences' },
  { code: 'RH_07', label: 'Turn-over', screen: 'rh', category: 'Développement compétences' },
  { code: 'RH_08', label: 'Charges personnel / CA', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_09', label: 'Masse salariale', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_10', label: 'Coût moyen par agent', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_11', label: 'Taux maîtrise ratio CP/CA', screen: 'rh', category: 'Maîtrise coûts RH' },
  { code: 'RH_12', label: 'Taux maîtrise masse salariale', screen: 'rh', category: 'Maîtrise coûts RH' },

  // ═══ Risque (14) ═══
  { code: 'RIS_01', label: 'Risque stratégique global', screen: 'risque', category: 'Stratégique' },
  { code: 'RIS_02', label: 'Non-conformité réglementaire', screen: 'risque', category: 'Stratégique' },
  { code: 'RIS_03', label: 'Risque liquidité', screen: 'risque', category: 'Financier' },
  { code: 'RIS_04', label: 'Risque recouvrement', screen: 'risque', category: 'Financier' },
  { code: 'RIS_05', label: 'Taux disponibilité réseau', screen: 'risque', category: 'Opérationnel' },
  { code: 'RIS_06', label: 'Postes vacants critiques', screen: 'risque', category: 'Opérationnel' },
  { code: 'RIS_07', label: 'Incidents sécurité détectés', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_08', label: 'Taux patch appliqué', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_09', label: 'Plans d\'actions en retard', screen: 'risque', category: 'Gouvernance' },
  { code: 'RIS_10', label: 'Recommandations audit clôturées', screen: 'risque', category: 'Gouvernance' },
  { code: 'RIS_11', label: 'Tentatives intrusion (mensuel)', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_12', label: 'Indisponibilité applis critiques', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_13', label: 'Taux résolution incidents critiques', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_14', label: 'Taux plans d\'actions non mis en œuvre', screen: 'risque', category: 'Gouvernance' },

  // ═══ Opérationnel (46) ═══
  { code: 'OPE_01', label: 'Km fibre optique déployée', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_02', label: 'Points de présence actifs', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_03', label: 'Localités connectées', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_04', label: 'Taux SLA opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_05', label: 'Litiges opérateurs ouverts', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_06', label: 'E-services déployés', screen: 'operationnel', category: 'Accès TIC' },
  { code: 'OPE_07', label: 'Utilisateurs e-services', screen: 'operationnel', category: 'Accès TIC' },
  { code: 'OPE_08', label: 'Projets en cours', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_09', label: 'Taux avancement projets', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_10', label: 'Linéaire FO exploitable mis à disposition', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_11', label: 'Taux linéaire FO exploitable', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_12', label: 'Sites Point de Coupure installés', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_13', label: 'Taux réalisation sites Point de Coupure', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_14', label: 'Sites Point de Coupure mis en service', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_15', label: 'Taux mise en service sites PC', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_16', label: 'Last Mile : Entités raccordées', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_17', label: 'Taux réalisation fonctionnalités', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_18', label: 'Taux mise en service fonctionnalités', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_19', label: 'Taux respect DMR', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_20', label: 'Taux défauts techniques', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_21', label: 'Taux disponibilité services', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_22', label: 'Linéaires par opérateur', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_23', label: 'Linéaires cumulés opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_24', label: 'Respect SLA opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_25', label: 'Établissements dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_26', label: 'Lycées dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_27', label: 'Universités dotées salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_28', label: 'Administrations dotées salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_29', label: 'Associations/ONG dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_30', label: 'Équipements distribués (PEUB)', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_31', label: 'Personnes formées innovation', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_32', label: 'CICN réalisés universités', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_33', label: 'Écart budgétaire (Variance Coût)', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_34', label: 'Taux exécution budgétaire (paiements)', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_35', label: 'Consommation budgétaire pluriannuel', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_36', label: 'Variance des délais', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_37', label: 'Taux avancement jalons', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_38', label: 'Taux conformité livrables', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_39', label: 'Taux achèvement livrables', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_40', label: 'Changements scope approuvés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_41', label: 'Procédures dématérialisées', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_42', label: 'Start-up accompagnés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_43', label: 'Nouveaux e-Services déployés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_44', label: 'Projets Smart City réalisés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_45', label: 'Taux réalisation Smart City', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_46', label: 'Entités connectées CCTD', screen: 'operationnel', category: 'Projets & Programmes' },

  // ═══ PTA (13) ═══
  { code: 'PTA_01', label: 'CA trimestriels tenus', screen: 'pta', category: 'Gouvernance' },
  { code: 'PTA_02', label: 'Taux marchés attribués PTA', screen: 'pta', category: 'Gouvernance' },
  { code: 'PTA_03', label: 'Km fibre PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_04', label: 'Localités connectées PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_05', label: 'E-services PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_06', label: 'Taux exécution budget PTA', screen: 'pta', category: 'Finance' },
  { code: 'PTA_07', label: 'EBE réalisé PTA', screen: 'pta', category: 'Finance' },
  { code: 'PTA_08', label: 'Procédures dématérialisées', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_09', label: 'Taux réalisation Smart City', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_10', label: 'Personnes formées innovation', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_11', label: 'Exécution budgétaire par programme', screen: 'pta', category: 'Finance' },
  { code: 'PTA_12', label: 'Marge brute d\'exploitation (EBE)', screen: 'pta', category: 'Finance' },
  { code: 'PTA_13', label: 'Ratio indépendance financière', screen: 'pta', category: 'Finance' },
];

const SCREEN_LABELS: Record<string, string> = {
  accueil: 'Accueil', gouvernance: 'Gouvernance', finance: 'Finance',
  rh: 'RH', risque: 'Risque', operationnel: 'Opérationnel', pta: 'PTA',
};

export function KpiCoverageTab() {
  const [search, setSearch] = useState('');
  const [screenFilter, setScreenFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: existingKpis } = useQuery({
    queryKey: ['kpi-coverage-check'],
    queryFn: async () => {
      const { data } = await supabase
        .from('kpi_values')
        .select('kpi_code, kpi_label, value_num, status, screen, category')
        .eq('period_year', new Date().getFullYear());
      return data ?? [];
    },
    staleTime: 30_000,
  });

  // Deduplicate: same kpi_code+screen = one entry
  const existingMap = useMemo(() => {
    const map = new Map<string, { value_num: number | null; status: string; kpi_label: string }>();
    for (const kpi of existingKpis ?? []) {
      const key = `${kpi.kpi_code}__${kpi.screen}`;
      if (!map.has(key)) map.set(key, kpi);
    }
    // Also index by code alone for accueil (which reuses codes from other screens)
    for (const kpi of existingKpis ?? []) {
      if (!map.has(kpi.kpi_code)) map.set(kpi.kpi_code, kpi);
    }
    return map;
  }, [existingKpis]);

  const lookup = (code: string, screen: string) => {
    return existingMap.get(`${code}__${screen}`) ?? existingMap.get(code);
  };

  const filtered = useMemo(() => {
    return CDC_KPIS.filter(k => {
      if (screenFilter !== 'all' && k.screen !== screenFilter) return false;
      if (statusFilter === 'covered' && !lookup(k.code, k.screen)) return false;
      if (statusFilter === 'missing' && lookup(k.code, k.screen)) return false;
      if (search) {
        const q = search.toLowerCase();
        return k.label.toLowerCase().includes(q) || k.code.toLowerCase().includes(q) || k.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [search, screenFilter, statusFilter, existingMap]);

  const stats = useMemo(() => {
    const total = CDC_KPIS.length;
    const covered = CDC_KPIS.filter(k => !!lookup(k.code, k.screen)).length;
    const byScreen: Record<string, { total: number; covered: number }> = {};
    for (const k of CDC_KPIS) {
      if (!byScreen[k.screen]) byScreen[k.screen] = { total: 0, covered: 0 };
      byScreen[k.screen].total++;
      if (lookup(k.code, k.screen)) byScreen[k.screen].covered++;
    }
    return { total, covered, rate: total > 0 ? Math.round((covered / total) * 100) : 0, byScreen };
  }, [existingMap]);

  const totalInDb = useMemo(() => {
    const unique = new Set<string>();
    for (const kpi of existingKpis ?? []) unique.add(`${kpi.kpi_code}__${kpi.screen}`);
    return unique.size;
  }, [existingKpis]);

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-3xl font-bold text-primary">{stats.rate}%</div>
          <div className="text-xs text-muted-foreground mt-1">Couverture CDC</div>
          <Progress value={stats.rate} className="mt-2 h-1.5" />
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-3xl font-bold text-foreground">{stats.covered}</div>
          <div className="text-xs text-muted-foreground mt-1">KPIs CDC couverts</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-3xl font-bold text-foreground">{stats.total}</div>
          <div className="text-xs text-muted-foreground mt-1">KPIs CDC référencés</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-3xl font-bold text-destructive">{stats.total - stats.covered}</div>
          <div className="text-xs text-muted-foreground mt-1">Non couverts</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-3xl font-bold text-muted-foreground">{totalInDb}</div>
          <div className="text-xs text-muted-foreground mt-1">Total en base</div>
        </div>
      </div>

      {/* Per-screen breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
        {Object.entries(stats.byScreen).map(([screen, s]) => {
          const rate = s.total > 0 ? Math.round((s.covered / s.total) * 100) : 0;
          return (
            <button
              key={screen}
              onClick={() => setScreenFilter(screenFilter === screen ? 'all' : screen)}
              className={`rounded-lg border p-2 text-center transition-colors cursor-pointer ${screenFilter === screen ? 'bg-primary/10 border-primary' : 'bg-card hover:bg-muted/50'}`}
            >
              <div className="text-xs font-medium truncate">{SCREEN_LABELS[screen] ?? screen}</div>
              <div className="text-lg font-bold">{rate}%</div>
              <div className="text-xs text-muted-foreground">{s.covered}/{s.total}</div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex gap-2 items-center flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un KPI..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={screenFilter} onValueChange={setScreenFilter}>
          <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les écrans</SelectItem>
            {Object.keys(SCREEN_LABELS).map(s => (
              <SelectItem key={s} value={s}>{SCREEN_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            <SelectItem value="covered">✅ Couverts</SelectItem>
            <SelectItem value="missing">❌ Manquants</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-card max-h-[500px] overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">Statut</TableHead>
              <TableHead className="w-24">Code</TableHead>
              <TableHead>Libellé CDC</TableHead>
              <TableHead className="w-28">Écran</TableHead>
              <TableHead className="w-36">Catégorie</TableHead>
              <TableHead className="w-24">Valeur</TableHead>
              <TableHead className="w-20">Qualité</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((k, idx) => {
              const data = lookup(k.code, k.screen);
              const exists = !!data;
              return (
                <TableRow key={`${k.code}-${k.screen}-${idx}`} className={exists ? '' : 'opacity-60'}>
                  <TableCell>
                    {exists
                      ? <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      : <XCircle className="h-4 w-4 text-destructive/60" />
                    }
                  </TableCell>
                  <TableCell className="font-mono text-xs">{k.code}</TableCell>
                  <TableCell className="text-sm">{k.label}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{SCREEN_LABELS[k.screen]}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{k.category}</TableCell>
                  <TableCell className="text-xs font-medium">
                    {data?.value_num != null ? data.value_num : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    {exists && data?.status && (
                      <span className={`inline-block h-2.5 w-2.5 rounded-full ${
                        data.status === 'green' ? 'bg-emerald-500' :
                        data.status === 'orange' ? 'bg-amber-500' :
                        data.status === 'red' ? 'bg-red-500' : 'bg-muted-foreground/40'
                      }`} />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} KPI{filtered.length > 1 ? 's' : ''} affichés · Référentiel CDC ANSUT 2026-2030 · {totalInDb} KPIs uniques en base
      </p>
    </div>
  );
}
