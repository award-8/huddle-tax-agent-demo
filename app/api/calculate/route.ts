import { NextRequest, NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";
import { calculateTax } from "@/tax-engine";
import type { TaxEngineInput } from "@/tax-engine/types";
import type { W2Data, NEC1099Data, K1099Data, T1098Data } from "@/types";
import { v4 as uuid } from "uuid";

function val(field: { value: number | string | null; confidence: number } | undefined, fallback: number = 0): number {
  if (!field || field.value === null) return fallback;
  return typeof field.value === "number" ? field.value : fallback;
}

function strVal(field: { value: string | null; confidence: number } | undefined, fallback: string = ""): string {
  if (!field || field.value === null) return fallback;
  return field.value;
}

export async function POST(request: NextRequest) {
  const { sessionId } = await request.json();
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();

  // Get extracted forms
  const forms = db.prepare(
    "SELECT * FROM extracted_forms WHERE session_id = ?"
  ).all(sessionId) as Array<{
    form_type: string;
    extracted_data: string;
  }>;

  // Get questionnaire
  const questionnaire = db.prepare(
    "SELECT * FROM questionnaire_responses WHERE session_id = ? ORDER BY completed_at DESC LIMIT 1"
  ).get(sessionId) as {
    filing_status: string;
    is_dependent: number;
    state_of_residence: string;
    has_business_expenses: number;
    business_expense_amount: number;
    estimated_payments_made: number;
    has_other_income: number;
    other_income_amount: number;
  } | undefined;

  if (!questionnaire) {
    return NextResponse.json({ error: "Questionnaire not completed" }, { status: 400 });
  }

  // Aggregate data from all forms
  let w2Wages = 0;
  let w2FederalWithholding = 0;
  let w2StateWithholding = 0;
  let selfEmploymentIncome = 0;
  let selfEmploymentFederalWithholding = 0;
  let tuitionPaid = 0;
  let scholarshipsReceived = 0;

  for (const form of forms) {
    const data = JSON.parse(form.extracted_data);

    switch (form.form_type) {
      case "W-2": {
        const w2 = data as W2Data;
        w2Wages += val(w2.wages_tips_compensation);
        w2FederalWithholding += val(w2.federal_tax_withheld);
        w2StateWithholding += val(w2.state_tax_withheld);
        break;
      }
      case "1099-NEC": {
        const nec = data as NEC1099Data;
        selfEmploymentIncome += val(nec.nonemployee_compensation);
        selfEmploymentFederalWithholding += val(nec.federal_tax_withheld);
        break;
      }
      case "1099-K": {
        const k = data as K1099Data;
        selfEmploymentIncome += val(k.gross_amount);
        selfEmploymentFederalWithholding += val(k.federal_tax_withheld);
        break;
      }
      case "1098-T": {
        const t = data as T1098Data;
        tuitionPaid += val(t.amounts_billed);
        scholarshipsReceived += val(t.scholarships_grants);
        break;
      }
    }
  }

  const input: TaxEngineInput = {
    taxYear: 2024,
    filingStatus: questionnaire.filing_status as TaxEngineInput["filingStatus"],
    isDependant: Boolean(questionnaire.is_dependent),
    stateOfResidence: questionnaire.state_of_residence,
    w2Wages,
    w2FederalWithholding,
    w2StateWithholding,
    selfEmploymentIncome,
    selfEmploymentFederalWithholding,
    businessExpenses: questionnaire.has_business_expenses ? questionnaire.business_expense_amount : 0,
    tuitionPaid,
    scholarshipsReceived,
    otherIncome: questionnaire.has_other_income ? questionnaire.other_income_amount : 0,
    estimatedPaymentsMade: questionnaire.estimated_payments_made,
  };

  // Run deterministic tax engine
  const result = calculateTax(input);

  // Store result
  const estimateId = uuid();
  db.prepare(
    `INSERT INTO tax_estimates (
      id, session_id, tax_year,
      gross_income, w2_wages, self_employment_income, other_income,
      business_expenses, net_self_employment_income,
      above_line_deductions, agi, standard_deduction, taxable_income,
      federal_income_tax, self_employment_tax, education_credits,
      total_federal_tax, total_federal_payments, federal_refund_or_owed,
      nc_taxable_income, nc_tax, nc_withholding, nc_refund_or_owed,
      total_refund_or_owed, reserve_recommendation, net_payout_estimate,
      effective_tax_rate, assumptions, warnings
    ) VALUES (
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?
    )`
  ).run(
    estimateId, sessionId, 2024,
    result.grossIncome, input.w2Wages, input.selfEmploymentIncome, input.otherIncome,
    input.businessExpenses, result.netSelfEmploymentIncome,
    result.aboveLineDeductions, result.agi, result.standardDeduction, result.taxableIncome,
    result.federalIncomeTax, result.selfEmploymentTax, result.educationCredit,
    result.totalFederalTax, result.totalFederalPayments, result.federalRefundOrOwed,
    result.ncTaxableIncome, result.ncTax, result.ncWithholding, result.ncRefundOrOwed,
    result.totalRefundOrOwed, result.reserveRecommendation, result.netPayoutEstimate,
    result.effectiveTaxRate, JSON.stringify(result.assumptions), JSON.stringify(result.warnings)
  );

  // Update session status
  db.prepare("UPDATE sessions SET status = 'calculated' WHERE id = ?").run(sessionId);
  logAuditEvent(sessionId, "tax_calculated", { estimateId });

  return NextResponse.json({ id: estimateId, ...result });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();
  const estimate = db.prepare(
    "SELECT * FROM tax_estimates WHERE session_id = ? ORDER BY calculated_at DESC LIMIT 1"
  ).get(sessionId) as Record<string, unknown> | undefined;

  if (!estimate) {
    return NextResponse.json({ error: "No estimate found" }, { status: 404 });
  }

  return NextResponse.json({
    ...estimate,
    assumptions: JSON.parse(estimate.assumptions as string),
    warnings: JSON.parse(estimate.warnings as string),
  });
}
