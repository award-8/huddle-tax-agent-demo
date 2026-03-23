export interface TaxEngineInput {
  taxYear: number;
  filingStatus: "single" | "married_filing_jointly" | "head_of_household";
  isDependant: boolean;
  stateOfResidence: string;

  // Income from forms
  w2Wages: number;
  w2FederalWithholding: number;
  w2StateWithholding: number;

  // Self-employment income (1099-NEC + 1099-K)
  selfEmploymentIncome: number;
  selfEmploymentFederalWithholding: number;
  businessExpenses: number;

  // Education (1098-T)
  tuitionPaid: number;
  scholarshipsReceived: number;

  // Other
  otherIncome: number;
  estimatedPaymentsMade: number;
}

export interface TaxEngineOutput {
  // Income
  grossIncome: number;
  netSelfEmploymentIncome: number;
  aboveLineDeductions: number;
  agi: number;
  standardDeduction: number;
  taxableIncome: number;

  // Federal
  federalIncomeTax: number;
  selfEmploymentTax: number;
  educationCredit: number;
  totalFederalTax: number;
  totalFederalPayments: number;
  federalRefundOrOwed: number;

  // State (NC)
  ncTaxableIncome: number;
  ncTax: number;
  ncWithholding: number;
  ncRefundOrOwed: number;

  // Combined
  totalRefundOrOwed: number;
  reserveRecommendation: number;
  netPayoutEstimate: number;

  // Meta
  effectiveTaxRate: number;
  assumptions: string[];
  warnings: string[];
}

export interface TaxBracket {
  min: number;
  max: number;
  rate: number;
}
