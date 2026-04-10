/* ── Health Score color logic ─────────────────────────────────── */

export function healthColor(score: number) {
  if (score >= 70) return 'hsl(var(--ansut-success))';
  if (score >= 40) return 'hsl(var(--ansut-warning))';
  return 'hsl(var(--destructive))';
}

export function healthLabel(score: number) {
  if (score >= 70) return 'Bon';
  if (score >= 40) return 'Attention';
  return 'Critique';
}

/* ── Module health status mapping ─────────────────────────────── */

export interface ModuleHealth {
  color: string;
  pulse: boolean;
}

export function getModuleHealth(groupLabel: string, globalScore: number): ModuleHealth | null {
  // Match current SideNavConfig groups: '' (primary), 'Plus' (secondary), '' (bottom)
  const moduleOffsets: Record<string, number> = {
    '': 0,        // Primary items — use global score directly
    'Plus': -5,   // Secondary/extended modules — slight penalty
  };
  const offset = moduleOffsets[groupLabel];
  if (offset === undefined) return null;
  const moduleScore = Math.max(0, Math.min(100, globalScore + offset));
  if (moduleScore >= 70) return { color: 'hsl(var(--ansut-success))', pulse: false };
  if (moduleScore >= 40) return { color: 'hsl(var(--ansut-warning))', pulse: false };
  return { color: 'hsl(var(--destructive))', pulse: true };
}
