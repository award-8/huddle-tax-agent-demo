const DEFAULT_SAFETY_MARGIN = 1.10; // 10% buffer

export function calculateReserve(
  totalTaxOwed: number,
  safetyMargin: number = DEFAULT_SAFETY_MARGIN
): number {
  if (totalTaxOwed <= 0) return 0;
  return Math.round(totalTaxOwed * safetyMargin * 100) / 100;
}

export function calculateNetPayout(
  grossNILIncome: number,
  reserveAmount: number
): number {
  return Math.round(Math.max(0, grossNILIncome - reserveAmount) * 100) / 100;
}
