export type FormType = "W-2" | "1099-NEC" | "1099-K" | "1098-T" | "unknown";
export type SessionStatus = "upload" | "review" | "questionnaire" | "calculated" | "complete";
export type ExtractionStatus = "pending" | "classifying" | "extracting" | "extracted" | "failed";
export type FilingStatus = "single" | "married_filing_jointly" | "head_of_household";

export interface Session {
  id: string;
  created_at: string;
  status: SessionStatus;
}

export interface UploadedDocument {
  id: string;
  session_id: string;
  filename: string;
  file_path: string;
  mime_type: string;
  upload_timestamp: string;
  form_type: FormType | null;
  classification_confidence: number | null;
  extraction_status: ExtractionStatus;
}

export interface ConfidentField<T = string | number | null> {
  value: T;
  confidence: number;
}

export interface W2Data {
  employer_name: ConfidentField<string>;
  employer_ein: ConfidentField<string>;
  employee_name: ConfidentField<string>;
  employee_ssn_last4: ConfidentField<string>;
  wages_tips_compensation: ConfidentField<number>;
  federal_tax_withheld: ConfidentField<number>;
  social_security_wages: ConfidentField<number>;
  social_security_tax_withheld: ConfidentField<number>;
  medicare_wages: ConfidentField<number>;
  medicare_tax_withheld: ConfidentField<number>;
  state: ConfidentField<string>;
  state_wages: ConfidentField<number>;
  state_tax_withheld: ConfidentField<number>;
}

export interface NEC1099Data {
  payer_name: ConfidentField<string>;
  payer_tin: ConfidentField<string>;
  nonemployee_compensation: ConfidentField<number>;
  federal_tax_withheld: ConfidentField<number>;
  state: ConfidentField<string>;
  state_income: ConfidentField<number>;
  state_tax_withheld: ConfidentField<number>;
}

export interface K1099Data {
  platform_name: ConfidentField<string>;
  gross_amount: ConfidentField<number>;
  number_of_transactions: ConfidentField<number>;
  federal_tax_withheld: ConfidentField<number>;
  state: ConfidentField<string>;
  state_gross_amount: ConfidentField<number>;
  state_tax_withheld: ConfidentField<number>;
}

export interface T1098Data {
  institution_name: ConfidentField<string>;
  amounts_billed: ConfidentField<number>;
  scholarships_grants: ConfidentField<number>;
  adjustments_prior_year: ConfidentField<number>;
  student_name: ConfidentField<string>;
}

export type ExtractedData = W2Data | NEC1099Data | K1099Data | T1098Data;

export interface ExtractedForm {
  id: string;
  document_id: string;
  session_id: string;
  form_type: FormType;
  extracted_data: ExtractedData;
  flagged_fields: string[];
  user_confirmed: boolean;
  extracted_at: string;
}

export interface QuestionnaireResponse {
  id: string;
  session_id: string;
  filing_status: FilingStatus;
  is_dependent: boolean;
  state_of_residence: string;
  has_business_expenses: boolean;
  business_expense_amount: number;
  estimated_payments_made: number;
  has_other_income: boolean;
  other_income_amount: number;
  other_income_description: string;
  completed_at: string;
}

export interface TaxEstimate {
  id: string;
  session_id: string;
  tax_year: number;
  // Income
  gross_income: number;
  w2_wages: number;
  self_employment_income: number;
  other_income: number;
  business_expenses: number;
  net_self_employment_income: number;
  // Adjustments
  above_line_deductions: number;
  agi: number;
  standard_deduction: number;
  taxable_income: number;
  // Federal
  federal_income_tax: number;
  self_employment_tax: number;
  education_credits: number;
  total_federal_tax: number;
  total_federal_payments: number;
  federal_refund_or_owed: number;
  // State
  nc_taxable_income: number;
  nc_tax: number;
  nc_withholding: number;
  nc_refund_or_owed: number;
  // Combined
  total_refund_or_owed: number;
  reserve_recommendation: number;
  net_payout_estimate: number;
  // Meta
  effective_tax_rate: number;
  assumptions: string[];
  warnings: string[];
  calculated_at: string;
}

export interface AuditEvent {
  id: string;
  session_id: string;
  event_type: string;
  event_data: Record<string, unknown>;
  timestamp: string;
}
