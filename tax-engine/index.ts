import type { TaxEngineInput, TaxEngineOutput } from "./types";
import { calculateFederalIncomeTax } from "./federal";
import { calculateSETax } from "./self-employment";
import { getStandardDeduction } from "./deductions";
import { calculateAOTC } from "./credits";
import { calculateNCTax } from "./state-nc";
import { calculateReserve, calculateNetPayout } from "./reserve";

/**
 * Main tax calculation function.
 * PURE FUNCTION — no AI, no network calls, no side effects.
 * All tax math is deterministic and auditable.
 */
export function calculateTax(input: TaxEngineInput): TaxEngineOutput {
  const assumptions: string[] = [];
  const warnings: string[] = [];

  // ---- Income ----
  const netSelfEmploymentIncome = Math.max(0, input.selfEmploymentIncome - input.businessExpenses);
  const grossIncome = input.w2Wages + netSelfEmploymentIncome + input.otherIncome;

  if (grossIncome <= 0) {
    warnings.push("Total gross income is zero or negative");
  }

  // ---- Self-Employment Tax ----
  const { seTax, deductibleHalf } = calculateSETax(netSelfEmploymentIncome, input.w2Wages);

  // ---- Above-the-line deductions ----
  const aboveLineDeductions = deductibleHalf;
  assumptions.push("Above-the-line deduction limited to deductible half of SE tax");

  // ---- AGI ----
  const agi = Math.max(0, grossIncome - aboveLineDeductions);

  // ---- Standard Deduction ----
  const earnedIncome = input.w2Wages + netSelfEmploymentIncome;
  const standardDeduction = getStandardDeduction(input.filingStatus, input.isDependant, earnedIncome);
  assumptions.push(`Using ${input.isDependant ? "dependent" : "standard"} deduction for ${input.filingStatus}: $${standardDeduction.toLocaleString()}`);

  // ---- Taxable Income ----
  const taxableIncome = Math.max(0, agi - standardDeduction);

  // ---- Federal Income Tax ----
  const federalIncomeTax = calculateFederalIncomeTax(taxableIncome, input.filingStatus);

  // ---- Education Credit ----
  let educationCredit = 0;
  if (input.tuitionPaid > 0) {
    educationCredit = calculateAOTC(input.tuitionPaid, input.scholarshipsReceived, agi, input.filingStatus);
    if (educationCredit > 0) {
      assumptions.push(`Applied simplified AOTC of $${educationCredit.toLocaleString()}`);
    }
  }

  // ---- Total Federal Tax ----
  const totalFederalTax = Math.max(0,
    Math.round((federalIncomeTax + seTax - educationCredit) * 100) / 100
  );

  // ---- Federal Payments ----
  const totalFederalPayments =
    input.w2FederalWithholding +
    input.selfEmploymentFederalWithholding +
    input.estimatedPaymentsMade;

  // ---- Federal Refund or Owed ----
  // Positive = refund, negative = owed
  const federalRefundOrOwed = Math.round((totalFederalPayments - totalFederalTax) * 100) / 100;

  // ---- NC State Tax ----
  let ncTaxableIncome = 0;
  let ncTax = 0;
  let ncWithholding = input.w2StateWithholding;
  let ncRefundOrOwed = 0;

  if (input.stateOfResidence === "NC") {
    const ncResult = calculateNCTax(agi, input.filingStatus);
    ncTaxableIncome = ncResult.ncTaxableIncome;
    ncTax = ncResult.ncTax;
    ncRefundOrOwed = Math.round((ncWithholding - ncTax) * 100) / 100;
    assumptions.push("NC state tax calculated at flat 4.50% rate");
  } else {
    assumptions.push(`State tax not calculated for ${input.stateOfResidence} — only NC supported in demo`);
    warnings.push(`State tax estimate only available for NC. ${input.stateOfResidence} not supported.`);
  }

  // ---- Combined ----
  const totalRefundOrOwed = Math.round((federalRefundOrOwed + ncRefundOrOwed) * 100) / 100;

  // ---- Reserve Recommendation ----
  const totalTaxOwed = Math.max(0, -totalRefundOrOwed);
  const reserveRecommendation = calculateReserve(totalTaxOwed);

  // ---- Net Payout ----
  const grossNILIncome = input.selfEmploymentIncome;
  const netPayoutEstimate = calculateNetPayout(grossNILIncome, reserveRecommendation);

  // ---- Effective Tax Rate ----
  const effectiveTaxRate = grossIncome > 0
    ? Math.round(((totalFederalTax + ncTax) / grossIncome) * 10000) / 10000
    : 0;

  // Standard assumptions
  assumptions.push("Tax year 2024 rates and brackets used");
  assumptions.push("No itemized deductions considered");
  assumptions.push("No AMT calculated");
  assumptions.push("Reserve includes 10% safety margin");

  return {
    grossIncome,
    netSelfEmploymentIncome,
    aboveLineDeductions,
    agi,
    standardDeduction,
    taxableIncome,
    federalIncomeTax,
    selfEmploymentTax: seTax,
    educationCredit,
    totalFederalTax,
    totalFederalPayments,
    federalRefundOrOwed,
    ncTaxableIncome,
    ncTax,
    ncWithholding,
    ncRefundOrOwed,
    totalRefundOrOwed,
    reserveRecommendation,
    netPayoutEstimate,
    effectiveTaxRate,
    assumptions,
    warnings,
  };
}
