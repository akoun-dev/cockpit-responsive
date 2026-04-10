import { useState, useMemo } from 'react';
import { Search, HelpCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqCategory {
  title: string;
  items: FaqItem[];
}

const FAQ_DATA: FaqCategory[] = [
  {
    title: '🔐 Authentification',
    items: [
      { question: 'Comment me connecter ?', answer: 'Rendez-vous sur la page de connexion et saisissez votre email et mot de passe. Si vous n\'avez pas de compte, contactez votre administrateur.' },
      { question: 'Comment me déconnecter ?', answer: 'Cliquez sur le bouton de déconnexion dans la barre supérieure (TopBar) en haut à droite de l\'écran.' },
      { question: 'Quels sont les différents rôles ?', answer: 'Il existe 4 rôles : DG (Direction Générale), PMO (Project Management Office), CT (Contrôleur Technique) et Admin. Chaque rôle donne accès à des modules spécifiques.' },
      { question: 'J\'ai oublié mon mot de passe', answer: 'Contactez votre administrateur pour réinitialiser votre mot de passe. La fonctionnalité de réinitialisation par email sera bientôt disponible.' },
    ],
  },
  {
    title: '🧭 Navigation',
    items: [
      { question: 'Comment naviguer entre les modules ?', answer: 'Utilisez la barre de navigation latérale (sidebar) à gauche. Cliquez sur l\'icône ou le nom du module pour y accéder.' },
      { question: 'Comment réduire la sidebar ?', answer: 'Cliquez sur l\'icône de menu (☰) dans la barre supérieure pour replier ou déplier la navigation latérale.' },
      { question: 'Comment utiliser les filtres ?', answer: 'Le panneau de filtres en haut permet de filtrer par année, trimestre, mois et direction. Les filtres s\'appliquent à tous les KPI du module actif.' },
      { question: 'Comment exporter les données ?', answer: 'Chaque module dispose de boutons d\'export en haut à droite. Vous pouvez exporter en PDF, Excel (XLSX) ou PowerPoint (PPTX).' },
    ],
  },
  {
    title: '📊 Modules métier',
    items: [
      { question: 'Que contient le module Accueil ?', answer: 'Le tableau de bord d\'accueil affiche un résumé global : score de santé, décisions en attente, compte à rebours AG, et bannière stratégique.' },
      { question: 'Que contient le module Finance ?', answer: 'Suivi budgétaire par direction, taux d\'exécution, endettement, ressources et rentabilité avec graphiques et tableaux détaillés.' },
      { question: 'Que contient le module Gouvernance ?', answer: 'Calendrier des instances (AG, CA, CODIR), ratios de gouvernance, conformité éthique, processus P2P et reporting.' },
      { question: 'Que contient le module Opérationnel ?', answer: 'Suivi des infrastructures réseau, accès TIC, opérateurs et projets opérationnels avec cartographie.' },
      { question: 'Que contient le module RH ?', answer: 'Effectifs par direction, annuaire des employés, coûts salariaux, taux de formation et indicateurs de performance.' },
      { question: 'Que contient le module Risques ?', answer: 'Registre des risques, matrice de risques (DMR), indicateurs par catégorie, plans d\'actions et suivi des contrôles.' },
      { question: 'Que contient le module PTA ?', answer: 'Plan de Travail Annuel avec objectifs, activités par trimestre, suivi budgétaire et taux d\'avancement.' },
      { question: 'Que contient le module Cartographie ?', answer: 'Carte interactive de Côte d\'Ivoire avec les sites d\'infrastructure, backbone réseau et zones de couverture.' },
      { question: 'Que contient le module Projets ?', answer: 'Portefeuille de 45 projets GIP avec suivi d\'avancement, jalons, budget consommé et niveau de risque.' },
      { question: 'Que contient le module Plan Stratégique 2030 ?', answer: 'Les 4 axes stratégiques ANSUT 2030 : Accès Universel, Usage Universel, Compétence Numérique et Gouvernance Interne.' },
      { question: 'Que contient le module GED ?', answer: 'Gestion Électronique des Documents : upload, recherche, catégorisation et téléchargement de documents.' },
      { question: 'Que contient le module Processus P2P ?', answer: 'Cockpit Procure-to-Pay (D365) : pipeline des marchés, SLA par étape, checklist de conformité et alertes.' },
      { question: 'Que contient le module Historique Décisions ?', answer: 'Suivi chronologique de toutes les décisions prises, leur statut de traitement et les commentaires associés.' },
      { question: 'Que contient l\'Assistant IA SUTA ?', answer: 'Un assistant conversationnel qui analyse vos données et fournit des recommandations stratégiques basées sur les KPI.' },
    ],
  },
  {
    title: '📈 Données & KPI',
    items: [
      { question: 'D\'où viennent les données ?', answer: 'Les données proviennent de la base de données centralisée, alimentée par les directions métier et les systèmes ERP (D365).' },
      { question: 'À quelle fréquence les données sont-elles mises à jour ?', answer: 'Les KPI sont mis à jour mensuellement ou trimestriellement selon les indicateurs. La date de dernière mise à jour est indiquée sur chaque KPI.' },
      { question: 'Que signifient les couleurs des KPI ?', answer: 'Vert = objectif atteint ou dépassé, Orange = vigilance (écart modéré), Rouge = alerte (écart significatif), Gris = donnée neutre ou non applicable.' },
      { question: 'Comment sont calculés les seuils ?', answer: 'Les seuils sont définis par la direction pour chaque KPI. Un KPI passe en rouge si la valeur s\'écarte de plus de 20% de la cible, en orange entre 10% et 20%.' },
    ],
  },
  {
    title: '🔧 Troubleshooting',
    items: [
      { question: 'L\'écran est vide après connexion', answer: 'Vérifiez que votre profil a bien des écrans autorisés. Contactez l\'administrateur pour vérifier vos droits d\'accès (screens_access).' },
      { question: 'Les graphiques ne s\'affichent pas', answer: 'Assurez-vous que des données existent pour la période sélectionnée. Essayez de changer l\'année ou le trimestre dans les filtres.' },
      { question: 'L\'application est lente', answer: 'Essayez de rafraîchir la page (F5). Si le problème persiste, vérifiez votre connexion internet ou contactez le support technique.' },
      { question: 'Je ne vois pas certains modules', answer: 'L\'accès aux modules dépend de votre rôle et de votre profil. Contactez l\'administrateur pour modifier vos droits.' },
      { question: 'L\'export ne fonctionne pas', answer: 'Vérifiez que vous avez des données affichées avant d\'exporter. L\'export génère un fichier à partir des données visibles à l\'écran.' },
    ],
  },
];

export function FaqScreen() {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return FAQ_DATA;
    const q = search.toLowerCase();
    return FAQ_DATA.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <HelpCircle className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">FAQ & Centre d'aide</h1>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher une question..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {filtered.length === 0 && (
        <p className="text-muted-foreground">Aucun résultat pour « {search} »</p>
      )}

      {filtered.map((category) => (
        <div key={category.title} className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">{category.title}</h2>
          <Accordion type="multiple" className="rounded-lg border bg-card">
            {category.items.map((item, idx) => (
              <AccordionItem key={idx} value={`${category.title}-${idx}`}>
                <AccordionTrigger className="px-4 text-left text-sm">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="px-4 text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ))}
    </div>
  );
}
