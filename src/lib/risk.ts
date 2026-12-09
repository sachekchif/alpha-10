/** The label and colour for a stored risk level, which may or may not include the word "risk". */
export function riskBadge(value?: string | null): { label: string; tone: 'good' | 'warn' | 'bad' | 'off' } {
  const level = (value ?? '').replace(/risk/i, '').trim().toLowerCase();
  if (!level) return { label: 'Risk not set', tone: 'off' };
  const tone = level.startsWith('high') ? 'bad' : level.startsWith('low') ? 'good' : 'warn';
  return { label: `${level.charAt(0).toUpperCase()}${level.slice(1)} risk`, tone };
}
