import type { KpiValue } from '@/types';
import logoUrl from '@/assets/logo-ansut.jpg';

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

function formatPeriod(kpi: KpiValue): string {
  let p = `${kpi.periodYear}`;
  if (kpi.periodQuarter) p += ` T${kpi.periodQuarter}`;
  if (kpi.periodMonth) p += ` M${kpi.periodMonth}`;
  return p;
}

function formatStatus(s: string): string {
  const map: Record<string, string> = { green: '✅ Vert', orange: '⚠️ Orange', red: '🔴 Rouge', neutral: '⚪ Neutre' };
  return map[s] ?? s;
}

function kpiToRow(kpi: KpiValue) {
  return {
    Code: kpi.kpiCode,
    Libellé: kpi.kpiLabel,
    Valeur: kpi.valueNum ?? kpi.valueText ?? '',
    Unité: kpi.unit,
    Cible: kpi.targetNum ?? kpi.targetText ?? '',
    Statut: formatStatus(kpi.status),
    Période: formatPeriod(kpi),
    Direction: kpi.direction ?? '',
  };
}

export async function exportToExcel(data: KpiValue[], screenLabel: string) {
  const XLSX = await import('xlsx');
  const rows = data.map(kpiToRow);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, screenLabel.slice(0, 31));

  const cols = Object.keys(rows[0] || {});
  ws['!cols'] = cols.map((col) => ({
    wch: Math.max(col.length, ...rows.map((r) => String((r as Record<string, unknown>)[col] ?? '').length)) + 2,
  }));

  XLSX.writeFile(wb, `ANSUT_${screenLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportToPdf(data: KpiValue[], screenLabel: string) {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;

  const doc = new jsPDF({ orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Logo
  try {
    const logoBase64 = await loadImageAsBase64(logoUrl);
    doc.addImage(logoBase64, 'JPEG', 14, 6, 22, 22);
  } catch { /* skip logo on error */ }

  // Header text
  doc.setFontSize(16);
  doc.text(`ANSUT — ${screenLabel}`, 42, 16);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Exporté le ${new Date().toLocaleDateString('fr-FR')}`, 42, 23);
  doc.setTextColor(0);

  // Separator line
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.5);
  doc.line(14, 30, pageWidth - 14, 30);

  const rows = data.map(kpiToRow);
  const columns = ['Code', 'Libellé', 'Valeur', 'Unité', 'Cible', 'Statut', 'Période', 'Direction'];

  autoTable(doc, {
    startY: 34,
    head: [columns],
    body: rows.map((r) => columns.map((c) => String((r as Record<string, unknown>)[c] ?? ''))),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [30, 58, 138] },
    didDrawPage: (hookData: { pageNumber: number }) => {
      const pageH = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Page ${hookData.pageNumber}`, pageWidth - 30, pageH - 8);
      doc.text(`ANSUT — ${new Date().toLocaleDateString('fr-FR')}`, 14, pageH - 8);
      doc.setTextColor(0);
    },
  });

  doc.save(`ANSUT_${screenLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportToPptx(data: KpiValue[], screenLabel: string) {
  const PptxGenJS = (await import('pptxgenjs')).default;
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  const dateStr = new Date().toLocaleDateString('fr-FR');
  const fileName = `ANSUT_${screenLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pptx`;

  // Load logo as base64
  let logoBase64: string | null = null;
  try {
    logoBase64 = await loadImageAsBase64(logoUrl);
  } catch { /* skip */ }

  // Slide 1 — Title
  const slide1 = pptx.addSlide();
  slide1.background = { color: '1E3A8A' };
  if (logoBase64) {
    slide1.addImage({ data: logoBase64, x: 0.5, y: 1.5, w: 1.2, h: 1.2 });
  }
  slide1.addText(`ANSUT — ${screenLabel}`, {
    x: 2, y: 1.5, w: 9, h: 1,
    fontSize: 28, color: 'FFFFFF', bold: true, fontFace: 'Arial',
  });
  slide1.addText(`Exporté le ${dateStr}`, {
    x: 2, y: 2.6, w: 9, h: 0.6,
    fontSize: 14, color: 'B0C4DE', fontFace: 'Arial',
  });
  slide1.addText(`ANSUT — ${dateStr}`, {
    x: 0.5, y: 7, w: 12, h: 0.4,
    fontSize: 8, color: 'B0C4DE', fontFace: 'Arial',
  });

  // Data slides
  const rows = data.map(kpiToRow);
  const columns = ['Code', 'Libellé', 'Valeur', 'Unité', 'Cible', 'Statut', 'Période', 'Direction'];
  const ROWS_PER_SLIDE = 15;
  const chunks: Record<string, unknown>[][] = [];
  for (let i = 0; i < rows.length; i += ROWS_PER_SLIDE) {
    chunks.push(rows.slice(i, i + ROWS_PER_SLIDE));
  }

  chunks.forEach((chunk, ci) => {
    const slide = pptx.addSlide();

    const headerRow = columns.map((c) => ({
      text: c, options: { bold: true, color: 'FFFFFF', fill: { color: '1E3A8A' }, fontSize: 9, fontFace: 'Arial' as const },
    }));

    const bodyRows = chunk.map((row, ri) =>
      columns.map((c) => ({
        text: String((row as Record<string, unknown>)[c] ?? ''),
        options: {
          fontSize: 8,
          fontFace: 'Arial' as const,
          fill: { color: ri % 2 === 0 ? 'F1F5F9' : 'FFFFFF' },
        },
      }))
    );

    slide.addTable([headerRow, ...bodyRows], {
      x: 0.3, y: 0.5, w: 12.6,
      border: { type: 'solid', pt: 0.5, color: 'CBD5E1' },
      colW: [1.2, 2.8, 1.2, 0.8, 1.2, 1.4, 1.2, 1.2],
    });

    slide.addText(`ANSUT — ${dateStr}  |  Page ${ci + 2}`, {
      x: 0.5, y: 7, w: 12, h: 0.4,
      fontSize: 8, color: '94A3B8', fontFace: 'Arial',
    });
  });

  pptx.writeFile({ fileName });
}
