import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Search, FileText, HelpCircle, Workflow, BarChart3 } from 'lucide-react';

interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  icon: React.ReactNode;
  excerpt: string;
  tags: string[];
}

const ARTICLES: KnowledgeArticle[] = [
  { id: '1', title: 'Comment ajouter un nouveau projet ?', category: 'Projets', icon: <FileText className="h-5 w-5" />, excerpt: 'Guide étape par étape pour créer et configurer un nouveau projet GIP dans le cockpit.', tags: ['projet', 'création', 'guide'] },
  { id: '2', title: 'Quel est le processus P2P ?', category: 'Processus', icon: <Workflow className="h-5 w-5" />, excerpt: 'Le processus Procure-to-Pay comprend 7 étapes : DA → VAL → REC → BC → LIVR → SF → PAY.', tags: ['p2p', 'processus', 'achat'] },
  { id: '3', title: 'Comment interpréter les ratios OHADA ?', category: 'Gouvernance', icon: <BarChart3 className="h-5 w-5" />, excerpt: 'Les ratios OHADA mesurent la santé financière : indépendance, liquidité, endettement, rentabilité, solvabilité.', tags: ['ohada', 'ratio', 'conformité'] },
  { id: '4', title: 'Matrice de criticité des risques', category: 'Risques', icon: <HelpCircle className="h-5 w-5" />, excerpt: 'Score = Probabilité × Impact. Échelle 1-5. Seuils : 1-5 Faible, 6-10 Moyen, 12-15 Élevé, 16-25 Critique.', tags: ['risque', 'matrice', 'scoring'] },
  { id: '5', title: 'SLA du processus P2P', category: 'Processus', icon: <Workflow className="h-5 w-5" />, excerpt: 'DA: 24h, VAL: 24h, REC: 24h, BC: 48h, LIVR: 120h, SF: 48h, PAY: 72h.', tags: ['sla', 'p2p', 'délai'] },
  { id: '6', title: 'Formules de calcul Finance', category: 'Finance', icon: <BarChart3 className="h-5 w-5" />, excerpt: 'Taux exécution = (Montant exécuté / Budget total) × 100. Alerte si < 50% ou > 100%.', tags: ['finance', 'budget', 'formule'] },
];

const CATEGORIES = ['Tous', 'Projets', 'Processus', 'Gouvernance', 'Risques', 'Finance'];

export function KnowledgeHubScreen() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tous');

  const filtered = ARTICLES.filter((a) => {
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.excerpt.toLowerCase().includes(search.toLowerCase()) || a.tags.some((t) => t.includes(search.toLowerCase()));
    const matchCat = category === 'Tous' || a.category === category;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BookOpen className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Knowledge Hub</h1>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher dans la base de connaissances..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((c) => (
          <Badge
            key={c}
            variant={category === c ? 'default' : 'outline'}
            className="cursor-pointer"
            onClick={() => setCategory(c)}
          >
            {c}
          </Badge>
        ))}
      </div>

      {/* Articles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((article) => (
          <Card key={article.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="text-primary mt-0.5">{article.icon}</div>
                <div>
                  <h3 className="font-semibold text-foreground">{article.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{article.excerpt}</p>
                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    <Badge variant="secondary" className="text-xs">{article.category}</Badge>
                    {article.tags.map((t) => (
                      <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-2 text-center py-12 text-muted-foreground">
            <Search className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Aucun article trouvé</p>
          </div>
        )}
      </div>
    </div>
  );
}
