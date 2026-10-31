/**
 * Masks a BVN, keeping the first 4 and last 2 digits visible.
 * The length is preserved: 22188198766 -> 2218*****66
 */
export function maskBvn(bvn?: string | null): string {
  if (!bvn) return '';
  const value = String(bvn).trim();
  if (value.length <= 6) return '*'.repeat(value.length);
  return `${value.slice(0, 4)}${'*'.repeat(value.length - 6)}${value.slice(-2)}`;
}
