

# Backlog de conformité KPMG — Plan de corrections

## Synthèse de l'audit

Sur 7 écrans audités, **5 non-conformités récurrentes** et **2 partielles** reviennent systématiquement. Les "Non vérifiable" (accès par profil, rapports partagés, actualisation auto) nécessitent une démo live ou une documentation — pas de code à changer.

## Points récurrents à corriger

```text
┌─────────────────────────────────────────┬──────────┬────────────┐
│ Point                                   │ Statut   │ Écrans     │
├─────────────────────────────────────────┼──────────┼────────────┤
│ R01 Description de l'écran              │ NON CONF │ TOUS (7)   │
│ R02 Bouton retour accueil               │ NON CONF │ 6 modules  │
│ R03 Date dernière MAJ (Accueil)         │ NON CONF │ Accueil    │
│ R04 Personnalisation drag & drop        │ NON CONF │ TOUS (7)   │
│ R05 Export données (Finance, RH)        │ NON CONF │ 2 écrans   │
│ R06 Filtres complets (plage de date)    │ PARTIEL  │ 6 modules  │
│ R07 Export données (Accueil)            │ PARTIEL  │ Accueil    │
└─────────────────────────────────────────┴──────────┴────────────┘
```

## Analyse du code existant

- **R02** (Bouton retour) : **Déjà implémenté** dans `ModuleCockpitHeader` (ligne 203-213). L'audit l'a noté comme non conforme, probablement parce que le bouton n'est pas assez visible ou parce que certains écrans ne passent pas par ce header. → Vérifier que chaque écran utilise bien `ModuleCockpitHeader` et rendre le bouton plus visible.
- **R03** (Date MAJ Accueil) : Le header a `useLastUpdateDate` mais l'Accueil n'utilise pas `ModuleCockpitHeader`. → Ajouter la date sur l'Accueil.
- **R04** (Drag & drop) : Existe sur l'Accueil (`DraggableWidgetGrid`) mais absent des modules. → Ajouter le drag & drop des KPI cards dans chaque module.
- **R06** (Filtres) : `FilterPanel` a Année/Trimestre/Mois/Direction/Région/Projet mais **manque la plage de dates** (date début/fin) et certains filtres spécifiques (criticité incidents pour Risques, type de contrat pour RH).

## Plan de correction (7 tâches)

### T01 — Ajouter description à tous les écrans
**Fichier modifié** : `ModuleCockpitHeader.tsx`
- Ajouter prop `moduleDescription: string` affichée sous le titre
- Texte descriptif en 1-2 lignes, visible au-dessus des KPIs

**Fichiers modifiés** : Chaque écran (AccueilScreen, GouvernanceScreen, FinanceScreen, OperationnelScreen, RhScreen, RisqueScreen, PtaScreen)
- Passer la description officielle CDC à chaque header

### T02 — Rendre le bouton Accueil plus visible
**Fichier** : `ModuleCockpitHeader.tsx`
- Remplacer le bouton ghost par un bouton outline avec label "Accueil"
- S'assurer que **tous les écrans** passent par `ModuleCockpitHeader`

### T03 — Ajouter date MAJ sur l'Accueil
**Fichier** : `AccueilScreen.tsx`
- Afficher la date de dernière mise à jour globale dans le header (requête sur `kpi_values` la plus récente)

### T04 — Ajouter plage de dates au FilterPanel
**Fichier** : `FilterPanel.tsx`
- Ajouter deux champs date (début/fin) avec le composant Calendar/Popover existant
- Stocker `dateFrom` et `dateTo` dans le store global filters

**Fichier** : `stores/useAppStore.ts`
- Ajouter `dateFrom: string | null` et `dateTo: string | null` aux filters

**Fichiers** : Ajouter filtres spécifiques manquants :
- RisqueScreen : filtre par criticité des incidents
- RhScreen : filtre par type de contrat

### T05 — Ajouter Export sur Finance et RH
**Fichier** : `FinanceScreen.tsx` — Ajouter `<ExportButtons>` dans le header (déjà disponible sur d'autres écrans)
**Fichier** : `RhScreen.tsx` — Idem

### T06 — Export partiel Accueil → complet
**Fichier** : `AccueilScreen.tsx`
- Ajouter `<ExportButtons>` avec les données agrégées du dashboard

### T07 — Drag & drop KPI sur les modules
**Composant** : Créer `DraggableTabContent.tsx` — wrapper réutilisable qui rend les cartes KPI déplaçables dans chaque onglet de module
- Utiliser `@dnd-kit` (déjà en dépendance pour l'Accueil)
- Persister l'ordre par module dans `localStorage`

**Fichiers** : GouvernanceScreen, FinanceScreen, OperationnelScreen, RhScreen, RisqueScreen, PtaScreen — envelopper les grilles KPI avec le nouveau wrapper

## Fichiers impactés (résumé)

| Fichier | Action |
|---------|--------|
| `ModuleCockpitHeader.tsx` | +description, bouton retour visible |
| `AccueilScreen.tsx` | +date MAJ, +export complet |
| `FilterPanel.tsx` | +plage de dates |
| `stores/useAppStore.ts` | +dateFrom/dateTo dans filters |
| `GouvernanceScreen.tsx` | +description, +drag & drop |
| `FinanceScreen.tsx` | +description, +export, +drag & drop |
| `OperationnelScreen.tsx` | +description, +drag & drop |
| `RhScreen.tsx` | +description, +export, +filtre contrat, +drag & drop |
| `RisqueScreen.tsx` | +description, +filtre criticité, +drag & drop |
| `PtaScreen.tsx` | +description, +drag & drop |
| `DraggableTabContent.tsx` | Créer — wrapper drag & drop modules |

## Points "Non vérifiable" (hors scope code)

Ces points nécessitent une **démonstration live** ou une **documentation** :
- **Gestion des accès par profil** → le système d'auth + RLS existe, à démontrer
- **Génération et partage de rapports** → `ReportCenterScreen` + `send-scheduled-reports` existent
- **Actualisation automatique** → Supabase Realtime + React Query `refetchInterval` en place

