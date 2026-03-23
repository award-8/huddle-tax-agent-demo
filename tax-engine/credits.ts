// Simplified American Opportunity Tax Credit (AOTC) calculation
// Max credit: $2,500 per student
// 100% of first $2,000 + 25% of next $2,000 in qualified expenses
// Phase-out: single AGI $80,000-$90,000; MFJ $160,000-$180,000

export function calculateAOTC(
  tuitionPaid: number,
  scholarships: number,
  agi: number,
  filingStatus: string
): number {
  const qualifiedExpenses = Math.max(0, tuitionPaid - scholarships);

  if (qualifiedExpenses <= 0) return 0;

  // Calculate base credit
  const first2000 = Math.min(qualifiedExpenses, 2000);
  const next2000 = Math.min(Math.max(0, qualifiedExpenses - 2000), 2000);
  const baseCredit = first2000 + next2000 * 0.25;

  // Phase-out
  let phaseoutStart: number;
  let phaseoutEnd: number;

  if (filingStatus === "married_filing_jointly") {
    phaseoutStart = 160000;
    phaseoutEnd = 180000;
  } else {
    phaseoutStart = 80000;
    phaseoutEnd = 90000;
  }

  if (agi <= phaseoutStart) return Math.round(baseCredit * 100) / 100;
  if (agi >= phaseoutEnd) return 0;

  const phaseoutFraction = (agi - phaseoutStart) / (phaseoutEnd - phaseoutStart);
  const reducedCredit = baseCredit * (1 - phaseoutFraction);

  return Math.round(reducedCredit * 100) / 100;
}
