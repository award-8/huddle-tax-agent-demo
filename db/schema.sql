CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'upload'
);

CREATE TABLE IF NOT EXISTS uploaded_documents (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  filename TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  upload_timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  form_type TEXT,
  classification_confidence REAL,
  extraction_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS extracted_forms (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES uploaded_documents(id),
  session_id TEXT NOT NULL REFERENCES sessions(id),
  form_type TEXT NOT NULL,
  extracted_data TEXT NOT NULL,
  flagged_fields TEXT NOT NULL DEFAULT '[]',
  user_confirmed INTEGER NOT NULL DEFAULT 0,
  extracted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS questionnaire_responses (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  filing_status TEXT NOT NULL DEFAULT 'single',
  is_dependent INTEGER NOT NULL DEFAULT 0,
  state_of_residence TEXT NOT NULL DEFAULT 'NC',
  has_business_expenses INTEGER NOT NULL DEFAULT 0,
  business_expense_amount REAL NOT NULL DEFAULT 0,
  estimated_payments_made REAL NOT NULL DEFAULT 0,
  has_other_income INTEGER NOT NULL DEFAULT 0,
  other_income_amount REAL NOT NULL DEFAULT 0,
  other_income_description TEXT NOT NULL DEFAULT '',
  completed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tax_estimates (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  tax_year INTEGER NOT NULL DEFAULT 2024,
  gross_income REAL NOT NULL,
  w2_wages REAL NOT NULL,
  self_employment_income REAL NOT NULL,
  other_income REAL NOT NULL,
  business_expenses REAL NOT NULL,
  net_self_employment_income REAL NOT NULL,
  above_line_deductions REAL NOT NULL,
  agi REAL NOT NULL,
  standard_deduction REAL NOT NULL,
  taxable_income REAL NOT NULL,
  federal_income_tax REAL NOT NULL,
  self_employment_tax REAL NOT NULL,
  education_credits REAL NOT NULL,
  total_federal_tax REAL NOT NULL,
  total_federal_payments REAL NOT NULL,
  federal_refund_or_owed REAL NOT NULL,
  nc_taxable_income REAL NOT NULL,
  nc_tax REAL NOT NULL,
  nc_withholding REAL NOT NULL,
  nc_refund_or_owed REAL NOT NULL,
  total_refund_or_owed REAL NOT NULL,
  reserve_recommendation REAL NOT NULL,
  net_payout_estimate REAL NOT NULL,
  effective_tax_rate REAL NOT NULL,
  assumptions TEXT NOT NULL DEFAULT '[]',
  warnings TEXT NOT NULL DEFAULT '[]',
  calculated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id),
  event_type TEXT NOT NULL,
  event_data TEXT NOT NULL DEFAULT '{}',
  timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);
