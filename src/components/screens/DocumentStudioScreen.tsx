import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FileText, BarChart3, Table2, Target, Users, Download, Share2, Loader2, Trash2, FileSpreadsheet, Presentation, FileOutput, Upload, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { generateDocument, downloadBlob, type TemplateId } from '@/lib/document-studio-generators';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { supabase } from '@/integrations/supabase/client';

interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  format: 'pdf' | 'xlsx' | 'pptx';
  category: string;
}

const TEMPLATES: DocumentTemplate[] = [
  { id: 'rapport_mensuel', name: 'Rapport Mensuel', description: 'Rapport complet avec KPIs, graphiques et synthèse de l\'activité mensuelle', icon: <FileText className="h-10 w-10" />, format: 'pdf', category: 'Finance' },
  { id: 'budget_detail', name: 'Budget Détaillé', description: 'Exécution budgétaire par direction avec répartition des dépenses', icon: <FileSpreadsheet className="h-10 w-10" />, format: 'xlsx', category: 'Finance' },
  { id: 'tableau_risques', name: 'Tableau Risques', description: 'Registre complet et matrice des risques avec plans d\'atténuation', icon: <Table2 className="h-10 w-10" />, format: 'pdf', category: 'Risque' },
  { id: 'plan_strategique', name: 'Plan Stratégique', description: 'Progression des 4 axes stratégiques Vision 2030', icon: <Presentation className="h-10 w-10" />, format: 'pptx', category: 'Stratégie' },
  { id: 'synthese_rh', name: 'Synthèse RH', description: 'Effectifs, répartition par genre et indicateurs de performance RH', icon: <Users className="h-10 w-10" />, format: 'pdf', category: 'RH' },
  { id: 'gantt_projets', name: 'Gantt Projets', description: 'Planning détaillé des projets GIP avec jalons et dépendances', icon: <BarChart3 className="h-10 w-10" />, format: 'xlsx', category: 'Projets' },
  { id: 'rapport_dg', name: 'Rapport DG', description: 'Synthèse exécutive pour le Directeur Général : KPIs clés, décisions, risques critiques', icon: <FileText className="h-10 w-10" />, format: 'pdf', category: 'Direction' },
  { id: 'rapport_ca', name: 'Rapport Conseil', description: 'Rapport trimestriel pour le Conseil d\'Administration : gouvernance, finances, conformité', icon: <FileText className="h-10 w-10" />, format: 'pdf', category: 'Direction' },
  { id: 'rapport_operationnel', name: 'Rapport Opérationnel', description: 'État d\'avancement projets, P2P, couverture réseau et indicateurs terrain', icon: <FileText className="h-10 w-10" />, format: 'pdf', category: 'Opérations' },
];

const FORMAT_COLORS: Record<string, string> = {
  pdf: 'bg-destructive/10 text-destructive border-destructive/20',
  xlsx: 'bg-green-500/10 text-green-700 border-green-500/20',
  pptx: 'bg-orange-500/10 text-orange-700 border-orange-500/20',
};

interface GeneratedDoc {
  id: string;
  name: string;
  generatedAt: Date;
  size: string;
  format: string;
  blob: Blob;
}

interface ExtractedData {
  kpis: { code?: string; label: string; value?: number | null; unit?: string; target?: number | null }[];
  montants: { amount: number; description: string; direction?: string; category?: string }[];
  dates: { date: string; description: string; type?: string }[];
  decisions: { problem: string; recommendation?: string; responsible?: string; deadline?: string }[];
  risques: { description: string; probability?: number; impact?: number; category?: string }[];
  summary: string;
}

const ALLOWED_EXTRACT_TYPES = ['text/plain', 'text/csv', 'text/markdown', 'application/json'];
const MAX_EXTRACT_SIZE = 5 * 1024 * 1024; // 5MB

export function DocumentStudioScreen() {
  const [generating, setGenerating] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedDoc[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const extractFileRef = useRef<HTMLInputElement>(null);

  const handleGenerate = async (template: DocumentTemplate) => {
    setGenerating(template.id);
    try {
      const { blob } = await generateDocument(template.id as TemplateId, template.format);
      const sizeMB = (blob.size / (1024 * 1024)).toFixed(2);
      const fileName = `${template.name.replace(/\s/g, '_')}_${new Date().toISOString().slice(0, 10)}.${template.format}`;
      const doc: GeneratedDoc = {
        id: crypto.randomUUID(),
        name: fileName,
        generatedAt: new Date(),
        size: `${sizeMB} MB`,
        format: template.format,
        blob,
      };
      setGenerated((prev) => [doc, ...prev]);
      toast.success(`Document "${template.name}" généré avec succès`);
      downloadBlob(blob, fileName);
    } catch (err: unknown) {
      console.error(err);
      toast.error(`Erreur lors de la génération : ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setGenerating(null);
    }
  };

  const handleDownload = (doc: GeneratedDoc) => {
    downloadBlob(doc.blob, doc.name);
  };

  const handleDelete = (id: string) => {
    setGenerated((prev) => prev.filter((d) => d.id !== id));
    toast.success('Document supprimé');
  };

  const handleExtractFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_EXTRACT_SIZE) {
      toast.error('Fichier trop volumineux (max 5 MB)');
      return;
    }

    setExtracting(true);
    setExtractedData(null);

    try {
      const text = await file.text();
      const { data, error } = await supabase.functions.invoke('document-extract', {
        body: { content: text, fileName: file.name },
      });

      if (error) throw new Error(error.message);
      const result = data?.result;
      if (result) {
        setExtractedData(result);
        toast.success('Extraction terminée');
      }
    } catch (err: unknown) {
      console.error(err);
      toast.error(`Erreur d'extraction : ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setExtracting(false);
      if (extractFileRef.current) extractFileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="document_studio"
        moduleLabel="Document Studio"
        moduleIcon={<FileOutput className="h-5 w-5 text-primary" />}
        moduleSummary={`${TEMPLATES.length} templates disponibles`}
      />

      {/* AI Extraction */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <Sparkles className="h-8 w-8 text-primary shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Extraction IA automatique</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Uploadez un document texte et l'IA extraira automatiquement les KPIs, montants, dates et décisions.
              </p>
              <div className="flex items-center gap-3 mt-3">
                <input
                  ref={extractFileRef}
                  type="file"
                  accept=".txt,.csv,.md,.json"
                  onChange={handleExtractFile}
                  className="hidden"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => extractFileRef.current?.click()}
                  disabled={extracting}
                  className="gap-2"
                >
                  {extracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {extracting ? 'Extraction...' : 'Charger un document'}
                </Button>
                <span className="text-xs text-muted-foreground">Formats : .txt, .csv, .md, .json (max 5 MB)</span>
              </div>
            </div>
          </div>

          {extractedData && (
            <div className="mt-4 space-y-3 border-t pt-4">
              {extractedData.summary && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-1">Résumé</h4>
                  <p className="text-sm text-foreground">{extractedData.summary}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {extractedData.kpis.length > 0 && (
                  <Badge variant="outline" className="text-xs">{extractedData.kpis.length} KPIs détectés</Badge>
                )}
                {extractedData.montants.length > 0 && (
                  <Badge variant="outline" className="text-xs">{extractedData.montants.length} montants</Badge>
                )}
                {extractedData.dates.length > 0 && (
                  <Badge variant="outline" className="text-xs">{extractedData.dates.length} dates</Badge>
                )}
                {extractedData.decisions.length > 0 && (
                  <Badge variant="outline" className="text-xs">{extractedData.decisions.length} décisions</Badge>
                )}
                {extractedData.risques.length > 0 && (
                  <Badge variant="outline" className="text-xs">{extractedData.risques.length} risques</Badge>
                )}
              </div>
              {extractedData.kpis.length > 0 && (
                <div className="text-xs space-y-1">
                  <h4 className="font-semibold text-muted-foreground uppercase">KPIs extraits</h4>
                  {extractedData.kpis.slice(0, 5).map((k, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-foreground">{k.label}</span>
                      {k.value != null && <Badge variant="secondary" className="text-xs">{k.value} {k.unit || ''}</Badge>}
                    </div>
                  ))}
                  {extractedData.kpis.length > 5 && <span className="text-muted-foreground">… +{extractedData.kpis.length - 5} autres</span>}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Templates Grid */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Sélectionner un template
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPLATES.map((t) => (
            <Card key={t.id} className="group hover:shadow-lg transition-all hover:border-primary/30">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="text-primary/80 group-hover:text-primary transition-colors shrink-0">
                    {t.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground">{t.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{t.description}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <Badge variant="outline" className={`text-xs uppercase font-mono ${FORMAT_COLORS[t.format] || ''}`}>
                        {t.format}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">{t.category}</Badge>
                    </div>
                  </div>
                </div>
                <Button
                  className="w-full mt-4"
                  size="sm"
                  disabled={generating === t.id}
                  onClick={() => handleGenerate(t)}
                >
                  {generating === t.id ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-2" />Génération en cours...</>
                  ) : (
                    'Utiliser'
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Generated documents */}
      {generated.length > 0 && (
        <div>
          <Separator className="mb-6" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
            Documents générés récemment
          </h2>
          <div className="space-y-2">
            {generated.map((doc) => (
              <Card key={doc.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Généré le {doc.generatedAt.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {doc.size}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8" title="Télécharger" onClick={() => handleDownload(doc)}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" title="Partager">
                      <Share2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      title="Supprimer"
                      onClick={() => handleDelete(doc.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {generated.length > 3 && (
            <Button variant="ghost" className="w-full mt-3 text-sm">
              Voir tous les documents
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
