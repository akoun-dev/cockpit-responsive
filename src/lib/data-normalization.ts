/**
 * DATA-09: Data normalization utilities
 * Standardize input data before persistence.
 */

/** Normalize direction codes to standard abbreviations */
const DIRECTION_ALIASES: Record<string, string> = {
  'direction finance et comptabilité': 'DFC',
  'direction financière': 'DFC',
  'direction financière et comptable': 'DFC',
  'dfc': 'DFC',
  'ddfc': 'DFC',
  'daf': 'DFC',
  'dfinance': 'DFC',
  'direction développement des infrastructures et rnhd': 'DDIR',
  'ddir': 'DDIR',
  'dsi': 'DDIR',
  'direction solutions et intégration des services': 'DSIS',
  'dsis': 'DSIS',
  'direction transformation digitale et innovation': 'DTDI',
  'direction transformation digitale & innovation': 'DTDI',
  'dtdi': 'DTDI',
  'direction ressources humaines et communication': 'DRHC',
  'drh': 'DRHC',
  'drhc': 'DRHC',
  'dcom': 'DRHC',
  'drhe': 'DRHC',
  'direction juridique et moyens généraux': 'DJMG',
  'djmg': 'DJMG',
  'daj': 'DJMG',
  'project management office': 'PMO',
  'pmo': 'PMO',
  'dpse': 'PMO',
  'direction générale': 'DDG',
  'direction_generale': 'DDG',
  'ddg': 'DDG',
  'dg': 'DDG',
  'audit': 'DDG',
  'daudite': 'DDG',
};

export function normalizeDirection(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return DIRECTION_ALIASES[key] ?? raw.trim().toUpperCase();
}

/** Normalize gender field */
export function normalizeGender(raw: string | null | undefined): string {
  if (!raw) return 'M';
  const v = raw.trim().toUpperCase();
  if (['F', 'FEMME', 'FEMALE', 'FEM'].includes(v)) return 'F';
  return 'M';
}

/** Normalize status fields */
export function normalizeStatus(raw: string | null | undefined): string {
  if (!raw) return 'actif';
  const v = raw.trim().toLowerCase();
  if (['inactif', 'inactive', 'désactivé', 'disabled'].includes(v)) return 'inactif';
  if (['suspendu', 'suspended'].includes(v)) return 'suspendu';
  return 'actif';
}

/** Clean and normalize monetary amounts (remove spaces, convert comma to dot) */
export function normalizeAmount(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  if (typeof raw === 'number') return raw;
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/** Normalize percentage values to 0-100 range */
export function normalizePercentage(raw: number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  // If value looks like a fraction (0-1), multiply by 100
  if (raw > 0 && raw <= 1) return raw * 100;
  // Clamp to 0-200 range (matching DB validation)
  return Math.max(0, Math.min(200, raw));
}

/** Normalize date strings to ISO format */
export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  // Handle DD/MM/YYYY format
  const frMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (frMatch) {
    return `${frMatch[3]}-${frMatch[2].padStart(2, '0')}-${frMatch[1].padStart(2, '0')}`;
  }
  // Try parsing as-is
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/** Trim and normalize text fields */
export function normalizeText(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return raw.trim().replace(/\s+/g, ' ');
}
