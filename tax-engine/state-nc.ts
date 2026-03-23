// North Carolina state tax (2024)
// Flat rate: 4.50% (effective for 2024 tax year)
// NC standard deduction: $12,750 single, $25,500 MFJ

const NC_TAX_RATE = 0.045;

const NC_STANDARD_DEDUCTIONS: Record<string, number> = {
  single: 12750,
  married_filing_jointly: 25500,
  head_of_household: 19125,
};

export function calculateNCTax(
  federalAGI: number,
  filingStatus: string
): { ncTaxableIncome: number; ncTax: number } {
  const ncStandardDeduction = NC_STANDARD_DEDUCTIONS[filingStatus] || NC_STANDARD_DEDUCTIONS.single;
  const ncTaxableIncome = Math.max(0, federalAGI - ncStandardDeduction);
  const ncTax = Math.round(ncTaxableIncome * NC_TAX_RATE * 100) / 100;

  return { ncTaxableIncome, ncTax };
}
