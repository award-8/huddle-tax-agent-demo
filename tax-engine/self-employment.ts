// Self-employment tax constants (2024)
const SE_TAX_RATE = 0.153; // 15.3% (12.4% SS + 2.9% Medicare)
const SS_WAGE_BASE_2024 = 168600;
const SE_INCOME_FACTOR = 0.9235; // 92.35% of net SE income is subject to SE tax

export function calculateSETax(
  netSelfEmploymentIncome: number,
  w2SocialSecurityWages: number = 0
): { seTax: number; deductibleHalf: number } {
  if (netSelfEmploymentIncome < 400) {
    return { seTax: 0, deductibleHalf: 0 };
  }

  const seEarnings = netSelfEmploymentIncome * SE_INCOME_FACTOR;

  // Social Security portion (12.4%) — limited by wage base minus W-2 SS wages
  const ssWageRoom = Math.max(0, SS_WAGE_BASE_2024 - w2SocialSecurityWages);
  const ssTaxableEarnings = Math.min(seEarnings, ssWageRoom);
  const ssTax = ssTaxableEarnings * 0.124;

  // Medicare portion (2.9%) — no wage limit
  const medicareTax = seEarnings * 0.029;

  const totalSETax = Math.round((ssTax + medicareTax) * 100) / 100;
  const deductibleHalf = Math.round(totalSETax / 2 * 100) / 100;

  return { seTax: totalSETax, deductibleHalf };
}
