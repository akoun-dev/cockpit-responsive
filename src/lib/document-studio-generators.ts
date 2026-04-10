import logoUrl from '@/assets/logo-ansut.jpg';
import { supabase } from '@/integrations/supabase/client';

async function loadImageAsBase64(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const BRAND_COLOR: [number, number, number] = [30, 58, 138];
const DATE_FR = () => new Date().toLocaleDateString('fr-FR');
const FILE_DATE = () => new Date().toISOString().slice(0, 10);

// ─── Shared header for PDF docs ───
async function addPdfHeader(doc: import('jspdf').jsPDF, title: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  try {
    const logoBase64 = await loadImageAsBase64(logoUrl);
    doc.addImage(logoBase64, 'JPEG', 14, 6, 22, 22);
  } catch { /* skip */ }
  doc.setFontSize(16);
  doc.text(`ANSUT — ${title}`, 42, 16);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Généré le ${DATE_FR()}`, 42, 23);
  doc.setTextColor(0);
  doc.setDrawColor(...BRAND_COLOR);
  doc.setLineWidth(0.5);
  doc.line(14, 30, pageWidth - 14, 30);
}

function addPdfFooter(doc: import('jspdf').jsPDF, pageNum: number) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(`Page ${pageNum}`, pw - 30, ph - 8);
  doc.text(`ANSUT — ${DATE_FR()}`, 14, ph - 8);
  doc.setTextColor(0);
}

// ─── RAPPORT MENSUEL (PDF) ───
export async function generateRapportMensuel(): Promise<Blob> {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape' });

  await addPdfHeader(doc, 'Rapport Mensuel');

  // Fetch KPIs
  const { data: kpis } = await supabase
    .from('kpi_values')
    .select('*')
    .order('screen')
    .limit(50);

  const rows = (kpis || []).map(k => [
    k.kpi_code,
    k.kpi_label,
    k.value_num != null ? String(k.value_num) : (k.value_text ?? '—'),
    k.unit,
    k.target_num != null ? String(k.target_num) : (k.target_text ?? '—'),
    k.status === 'green' ? '✅' : k.status === 'orange' ? '⚠️' : k.status === 'red' ? '🔴' : '⚪',
    k.screen,
  ]);

  autoTable(doc, {
    startY: 34,
    head: [['Code', 'KPI', 'Valeur', 'Unité', 'Cible', 'Statut', 'Module']],
    body: rows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: BRAND_COLOR },
    didDrawPage: (d: { pageNumber: number }) => addPdfFooter(doc, d.pageNumber),
  });

  return doc.output('blob');
}

// ─── BUDGET DÉTAILLÉ (XLSX) ───
export async function generateBudgetDetail(): Promise<Blob> {
  const XLSX = await import('xlsx');

  const { data: lines } = await supabase
    .from('budget_lines')
    .select('*')
    .order('direction')
    .limit(200);

  const rows = (lines || []).map(l => ({
    Direction: l.direction,
    Programme: l.programme,
    Description: l.description,
    'Budget (FCFA)': l.budget_amount,
    'Engagé': l.committed_amount ?? 0,
    'Réalisé': l.actual_amount ?? 0,
    'Taux exécution (%)': l.execution_rate ?? 0,
    Statut: l.status ?? '',
    Année: l.year,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const cols = Object.keys(rows[0] || {});
  ws['!cols'] = cols.map(c => ({ wch: Math.max(c.length, 14) }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Budget Détaillé');

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ─── TABLEAU RISQUES (PDF) ───
export async function generateTableauRisques(): Promise<Blob> {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape' });

  await addPdfHeader(doc, 'Tableau des Risques');

  const { data: risks } = await supabase
    .from('risks')
    .select('*')
    .order('residual_risk_score', { ascending: false })
    .limit(50);

  const rows = (risks || []).map(r => [
    r.reference,
    r.name,
    r.category,
    r.probability_level ?? '—',
    r.impact_level ?? '—',
    r.gross_risk_score ?? '—',
    r.residual_risk_score ?? '—',
    r.status ?? '',
    r.responsible_direction,
  ]);

  autoTable(doc, {
    startY: 34,
    head: [['Réf', 'Risque', 'Catégorie', 'Prob.', 'Impact', 'Brut', 'Résid.', 'Statut', 'Direction']],
    body: rows,
    styles: { fontSize: 7 },
    headStyles: { fillColor: BRAND_COLOR },
    didDrawPage: (d: { pageNumber: number }) => addPdfFooter(doc, d.pageNumber),
  });

  return doc.output('blob');
}

// ─── PLAN STRATÉGIQUE (PPTX) ───
export async function generatePlanStrategique(): Promise<Blob> {
  const PptxGenJS = (await import('pptxgenjs')).default;
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  let logoBase64: string | null = null;
  try { logoBase64 = await loadImageAsBase64(logoUrl); } catch { /* skip */ }

  // Title slide
  const s1 = pptx.addSlide();
  s1.background = { color: '1E3A8A' };
  if (logoBase64) s1.addImage({ data: logoBase64, x: 0.5, y: 1.5, w: 1.2, h: 1.2 });
  s1.addText('Plan Stratégique — Vision 2030', { x: 2, y: 1.5, w: 9, h: 1, fontSize: 28, color: 'FFFFFF', bold: true, fontFace: 'Arial' });
  s1.addText(`Généré le ${DATE_FR()}`, { x: 2, y: 2.6, w: 9, h: 0.6, fontSize: 14, color: 'B0C4DE', fontFace: 'Arial' });

  // Fetch axes
  const { data: axes } = await supabase
    .from('strategic_axes')
    .select('*')
    .order('display_order');

  (axes || []).forEach(axe => {
    const slide = pptx.addSlide();
    slide.addText(axe.name, { x: 0.5, y: 0.3, w: 12, h: 0.8, fontSize: 22, bold: true, color: '1E3A8A', fontFace: 'Arial' });
    slide.addText(axe.description ?? '', { x: 0.5, y: 1.2, w: 12, h: 0.8, fontSize: 12, color: '475569', fontFace: 'Arial' });

    const pct = axe.target_value ? Math.round(((axe.current_value ?? 0) / axe.target_value) * 100) : 0;
    // Progress bar background
    slide.addShape(pptx.ShapeType.rect, { x: 0.5, y: 2.2, w: 8, h: 0.4, fill: { color: 'E2E8F0' } });
    // Progress bar fill
    slide.addShape(pptx.ShapeType.rect, { x: 0.5, y: 2.2, w: Math.max(0.1, 8 * pct / 100), h: 0.4, fill: { color: '1E3A8A' } });
    slide.addText(`${pct}%`, { x: 9, y: 2.1, w: 2, h: 0.6, fontSize: 18, bold: true, color: '1E3A8A', fontFace: 'Arial' });

    slide.addText(`ANSUT — ${DATE_FR()}`, { x: 0.5, y: 7, w: 12, h: 0.4, fontSize: 8, color: '94A3B8', fontFace: 'Arial' });
  });

  const out = await pptx.write({ outputType: 'blob' });
  return out as Blob;
}

// ─── SYNTHÈSE RH (PDF) ───
export async function generateSyntheseRh(): Promise<Blob> {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape' });

  await addPdfHeader(doc, 'Synthèse RH');

  const { data: stats } = await supabase
    .from('employee_stats')
    .select('*')
    .order('direction')
    .limit(100);

  const rows = (stats || []).map(s => [
    s.direction,
    s.total_count ?? 0,
    s.male_count ?? 0,
    s.female_count ?? 0,
    s.total_count ? `${Math.round(((s.female_count ?? 0) / s.total_count) * 100)}%` : '—',
    s.presence_rate != null ? `${s.presence_rate}%` : '—',
    s.training_rate != null ? `${s.training_rate}%` : '—',
    `${s.year}-${String(s.month).padStart(2, '0')}`,
  ]);

  autoTable(doc, {
    startY: 34,
    head: [['Direction', 'Total', 'H', 'F', '% F', 'Présence', 'Formation', 'Période']],
    body: rows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: BRAND_COLOR },
    didDrawPage: (d: { pageNumber: number }) => addPdfFooter(doc, d.pageNumber),
  });

  return doc.output('blob');
}

// ─── GANTT PROJETS (XLSX) ───
export async function generateGanttProjets(): Promise<Blob> {
  const XLSX = await import('xlsx');

  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .order('start_date')
    .limit(200);

  const rows = (projects || []).map(p => ({
    Code: p.code ?? '',
    Projet: p.name,
    Direction: p.direction ?? '',
    Statut: p.status,
    'Début': p.start_date ?? '',
    'Fin': p.end_date ?? '',
    'Avancement (%)': p.progress ?? 0,
    'Budget (FCFA)': p.budget ?? 0,
    'Consommé': p.budget_consumed ?? 0,
    Priorité: p.priority ?? '',
    Risque: p.risk_level ?? '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const cols = Object.keys(rows[0] || {});
  ws['!cols'] = cols.map(c => ({ wch: Math.max(c.length, 14) }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Projets');

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ─── Registry ───
export type TemplateId = 'rapport_mensuel' | 'budget_detail' | 'tableau_risques' | 'plan_strategique' | 'synthese_rh' | 'gantt_projets';

const MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const GENERATORS: Record<TemplateId, () => Promise<Blob>> = {
  rapport_mensuel: generateRapportMensuel,
  budget_detail: generateBudgetDetail,
  tableau_risques: generateTableauRisques,
  plan_strategique: generatePlanStrategique,
  synthese_rh: generateSyntheseRh,
  gantt_projets: generateGanttProjets,
};

export async function generateDocument(templateId: TemplateId, format: string): Promise<{ blob: Blob; mimeType: string }> {
  const generator = GENERATORS[templateId];
  if (!generator) throw new Error(`Unknown template: ${templateId}`);
  const blob = await generator();
  return { blob, mimeType: MIME_MAP[format] || 'application/octet-stream' };
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
