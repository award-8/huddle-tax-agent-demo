// 2024 Standard Deduction amounts
const STANDARD_DEDUCTIONS_2024: Record<string, number> = {
  single: 14600,
  married_filing_jointly: 29200,
  head_of_household: 21900,
};

// Dependent standard deduction: greater of $1,300 or earned income + $450, up to the normal standard deduction
export function getStandardDeduction(
  filingStatus: string,
  isDependant: boolean,
  earnedIncome: number = 0
): number {
  const normalDeduction = STANDARD_DEDUCTIONS_2024[filingStatus] || STANDARD_DEDUCTIONS_2024.single;

  if (!isDependant) {
    return normalDeduction;
  }

  // Dependent: limited standard deduction
  const dependentDeduction = Math.max(1300, earnedIncome + 450);
  return Math.min(dependentDeduction, normalDeduction);
}
