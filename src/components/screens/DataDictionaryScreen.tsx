import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Database, Search, Table2, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import type { ScreenId } from '@/types';

interface DataEntity {
  table: string;
  description: string;
  module: ScreenId;
  columns: { name: string; type: string; description: string }[];
}

const DATA_ENTITIES: DataEntity[] = [
  {
    table: 'kpi_values',
    description: 'Valeurs des indicateurs de performance (KPIs) pour tous les modules.',
    module: 'accueil',
    columns: [
      { name: 'kpi_code', type: 'text', description: 'Code unique du KPI (ex: FIN_01)' },
      { name: 'kpi_label', type: 'text', description: 'Libellé descriptif' },
      { name: 'value_num', type: 'numeric', description: 'Valeur numérique courante' },
      { name: 'target_num', type: 'numeric', description: 'Valeur cible' },
      { name: 'unit', type: 'text', description: 'Unité (%, FCFA, km, jours)' },
      { name: 'status', type: 'text', description: 'Statut : green, orange, red, neutral' },
      { name: 'screen', type: 'text', description: 'Module associé' },
      { name: 'period_year', type: 'integer', description: 'Année de la période' },
    ],
  },
  {
    table: 'projects',
    description: 'Portefeuille des projets GIP avec suivi budgétaire et avancement.',
    module: 'projets',
    columns: [
      { name: 'code', type: 'text', description: 'Code projet' },
      { name: 'name', type: 'text', description: 'Nom du projet' },
      { name: 'status', type: 'text', description: 'en_cours, termine, suspendu' },
      { name: 'budget', type: 'numeric', description: 'Budget alloué (FCFA)' },
      { name: 'progress', type: 'numeric', description: 'Avancement en %' },
      { name: 'direction', type: 'text', description: 'Direction responsable' },
    ],
  },
  {
    table: 'budget_lines',
    description: 'Lignes budgétaires détaillées par programme et direction.',
    module: 'finance',
    columns: [
      { name: 'programme', type: 'text', description: 'Programme budgétaire' },
      { name: 'direction', type: 'text', description: 'Direction responsable' },
      { name: 'budget_amount', type: 'bigint', description: 'Montant budgété' },
      { name: 'actual_amount', type: 'bigint', description: 'Montant réalisé' },
      { name: 'execution_rate', type: 'numeric', description: 'Taux d\'exécution' },
    ],
  },
  {
    table: 'risks',
    description: 'Registre des risques avec évaluation brute et résiduelle.',
    module: 'risque',
    columns: [
      { name: 'name', type: 'text', description: 'Intitulé du risque' },
      { name: 'category', type: 'text', description: 'Catégorie (stratégique, opérationnel, financier, technologique)' },
      { name: 'gross_risk_score', type: 'numeric', description: 'Score risque brut' },
      { name: 'residual_risk_score', type: 'numeric', description: 'Score risque résiduel' },
    ],
  },
  {
    table: 'employees',
    description: 'Annuaire des agents avec poste, direction et statut.',
    module: 'rh',
    columns: [
      { name: 'matricule', type: 'text', description: 'Matricule unique' },
      { name: 'full_name', type: 'text', description: 'Nom complet' },
      { name: 'direction', type: 'text', description: 'Direction' },
      { name: 'gender', type: 'text', description: 'Genre (M/F)' },
      { name: 'status', type: 'text', description: 'actif, inactif' },
    ],
  },
  {
    table: 'pta_objectives',
    description: 'Objectifs du Plan de Travail Annuel avec indicateurs cibles.',
    module: 'pta',
    columns: [
      { name: 'reference', type: 'text', description: 'Code de référence' },
      { name: 'name', type: 'text', description: 'Intitulé de l\'objectif' },
      { name: 'strategic_axis', type: 'text', description: 'Axe stratégique' },
      { name: 'current_value', type: 'numeric', description: 'Valeur courante' },
      { name: 'target_value', type: 'numeric', description: 'Valeur cible' },
    ],
  },
  {
    table: 'geo_sites',
    description: 'Sites géographiques (tours, data centers, points de présence).',
    module: 'cartographie',
    columns: [
      { name: 'code', type: 'text', description: 'Code site' },
      { name: 'name', type: 'text', description: 'Nom du site' },
      { name: 'region', type: 'text', description: 'Région' },
      { name: 'type', type: 'text', description: 'Type d\'infrastructure' },
      { name: 'status', type: 'text', description: 'Statut opérationnel' },
    ],
  },
  {
    table: 'pending_decisions',
    description: 'Décisions en attente de validation par la direction.',
    module: 'historique_decisions',
    columns: [
      { name: 'problem', type: 'text', description: 'Description du problème' },
      { name: 'status', type: 'text', description: 'pending, approved, rejected, deferred' },
      { name: 'priority', type: 'text', description: 'high, medium, low' },
      { name: 'deadline', type: 'text', description: 'Date limite' },
    ],
  },
  {
    table: 'p2p_timeline',
    description: 'Pipeline Procure-to-Pay avec suivi SLA par étape.',
    module: 'processus_p2p',
    columns: [
      { name: 'reference', type: 'text', description: 'Référence du marché' },
      { name: 'supplier_name', type: 'text', description: 'Fournisseur' },
      { name: 'current_step', type: 'text', description: 'Étape en cours' },
      { name: 'sla_compliance', type: 'integer', description: 'Conformité SLA en %' },
    ],
  },
  {
    table: 'audit_trail',
    description: 'Journal d\'audit des modifications de données.',
    module: 'audit',
    columns: [
      { name: 'table_name', type: 'text', description: 'Table modifiée' },
      { name: 'action', type: 'text', description: 'Type d\'action (INSERT, UPDATE, DELETE)' },
      { name: 'changed_fields', type: 'text[]', description: 'Champs modifiés' },
      { name: 'changed_by', type: 'uuid', description: 'Utilisateur auteur' },
    ],
  },
];

const MODULE_LABELS: Partial<Record<ScreenId, string>> = {
  accueil: 'Accueil',
  projets: 'Projets',
  finance: 'Finance',
  risque: 'Risque',
  rh: 'Ressources Humaines',
  pta: 'PTA',
  cartographie: 'Cartographie',
  historique_decisions: 'Décisions',
  processus_p2p: 'P2P',
  audit: 'Audit',
};

export function DataDictionaryScreen() {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);

  const filtered = useMemo(() => {
    return DATA_ENTITIES.filter((e) => {
      const matchesSearch =
        !search ||
        e.table.toLowerCase().includes(search.toLowerCase()) ||
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.columns.some((c) => c.name.toLowerCase().includes(search.toLowerCase()));
      const matchesModule = moduleFilter === 'all' || e.module === moduleFilter;
      return matchesSearch && matchesModule;
    });
  }, [search, moduleFilter]);

  const modules = [...new Set(DATA_ENTITIES.map((e) => e.module))];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Database className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Dictionnaire de Données</h1>
        <Badge variant="secondary">{DATA_ENTITIES.length} entités</Badge>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher une table, colonne ou description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={moduleFilter} onValueChange={setModuleFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Module" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les modules</SelectItem>
            {modules.map((m) => (
              <SelectItem key={m} value={m}>
                {MODULE_LABELS[m] || m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Entity cards */}
      <div className="space-y-3">
        {filtered.map((entity) => (
          <Card
            key={entity.table}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setExpanded(expanded === entity.table ? null : entity.table)}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Table2 className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base font-mono">{entity.table}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    {entity.columns.length} colonnes
                  </Badge>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveScreen(entity.module);
                    }}
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    {MODULE_LABELS[entity.module] || entity.module}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{entity.description}</p>
            </CardHeader>
            {expanded === entity.table && (
              <CardContent className="pt-0">
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full text-sm" role="table">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Colonne</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Type</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entity.columns.map((col) => (
                        <tr key={col.name} className="border-t">
                          <td className="px-3 py-2 font-mono text-xs text-foreground">{col.name}</td>
                          <td className="px-3 py-2">
                            <Badge variant="secondary" className="text-xs font-mono">
                              {col.type}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{col.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
