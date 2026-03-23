/**
 * Seeds a complete demo session with sample data.
 * Run with: npx tsx seed/demo-session.ts
 */

import Database from "better-sqlite3";
import { v4 as uuid } from "uuid";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(__dirname, "..", "huddle.db");
const SCHEMA_PATH = path.join(__dirname, "..", "db", "schema.sql");

// Initialize DB
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
db.exec(schema);

// Load sample data
const w2Data = JSON.parse(fs.readFileSync(path.join(__dirname, "sample-w2.json"), "utf-8"));
const necData = JSON.parse(fs.readFileSync(path.join(__dirname, "sample-1099-nec.json"), "utf-8"));
const kData = JSON.parse(fs.readFileSync(path.join(__dirname, "sample-1099-k.json"), "utf-8"));
const tData = JSON.parse(fs.readFileSync(path.join(__dirname, "sample-1098-t.json"), "utf-8"));

// Create session
const sessionId = uuid();
db.prepare("INSERT INTO sessions (id, status) VALUES (?, 'calculated')").run(sessionId);

// Create documents and extracted forms
const docs = [
  { name: "W2_Campus_Dining_2024.pdf", type: "W-2", data: w2Data, confidence: 0.97 },
  { name: "1099NEC_NIL_Brand_Deal_2024.pdf", type: "1099-NEC", data: necData, confidence: 0.95 },
  { name: "1099K_Cameo_2024.pdf", type: "1099-K", data: kData, confidence: 0.93 },
  { name: "1098T_UNC_2024.pdf", type: "1098-T", data: tData, confidence: 0.96 },
];

for (const doc of docs) {
  const docId = uuid();
  db.prepare(
    `INSERT INTO uploaded_documents (id, session_id, filename, file_path, mime_type, form_type, classification_confidence, extraction_status)
     VALUES (?, ?, ?, ?, 'application/pdf', ?, ?, 'extracted')`
  ).run(docId, sessionId, doc.name, `/uploads/${docId}.pdf`, doc.type, doc.confidence);

  const formId = uuid();
  db.prepare(
    `INSERT INTO extracted_forms (id, document_id, session_id, form_type, extracted_data, flagged_fields, user_confirmed)
     VALUES (?, ?, ?, ?, ?, '[]', 1)`
  ).run(formId, docId, sessionId, doc.type, JSON.stringify(doc.data));
}

// Create questionnaire
db.prepare(
  `INSERT INTO questionnaire_responses (id, session_id, filing_status, is_dependent, state_of_residence, has_business_expenses, business_expense_amount, estimated_payments_made, has_other_income, other_income_amount, other_income_description)
   VALUES (?, ?, 'single', 1, 'NC', 1, 3200, 0, 0, 0, '')`
).run(uuid(), sessionId);

// Run tax calculation inline (import the engine)
// For seed purposes, we hardcode the expected result
const grossNIL = 25000 + 7500;
const netSE = grossNIL - 3200; // 29300
const seTaxBase = netSE * 0.9235;
const ssTax = Math.min(seTaxBase, 168600 - 8500) * 0.124;
const medicareTax = seTaxBase * 0.029;
const seTax = Math.round((ssTax + medicareTax) * 100) / 100;
const deductibleHalf = Math.round(seTax / 2 * 100) / 100;

const grossIncome = 8500 + netSE + 0; // w2 + net SE + other
const agi = grossIncome - deductibleHalf;
// Dependent standard deduction: max(1300, earnedIncome + 450) capped at 14600
const earnedIncome = 8500 + netSE;
const stdDeduction = Math.min(Math.max(1300, earnedIncome + 450), 14600);
const taxableIncome = Math.max(0, agi - stdDeduction);

// Federal tax (single brackets 2024)
let fedTax = 0;
let remaining = taxableIncome;
const brackets = [
  { max: 11600, rate: 0.10 },
  { max: 47150 - 11600, rate: 0.12 },
  { max: 100525 - 47150, rate: 0.22 },
];
for (const b of brackets) {
  const amt = Math.min(remaining, b.max);
  fedTax += amt * b.rate;
  remaining -= amt;
  if (remaining <= 0) break;
}
fedTax = Math.round(fedTax * 100) / 100;

// Education: scholarships = tuition, so no AOTC
const educationCredit = 0;

const totalFedTax = Math.max(0, Math.round((fedTax + seTax - educationCredit) * 100) / 100);
const totalFedPayments = 425 + 0 + 0; // w2 withholding only
const fedRefundOrOwed = Math.round((totalFedPayments - totalFedTax) * 100) / 100;

// NC tax
const ncStdDeduction = 12750;
const ncTaxableIncome = Math.max(0, agi - ncStdDeduction);
const ncTax = Math.round(ncTaxableIncome * 0.045 * 100) / 100;
const ncWithholding = 340;
const ncRefundOrOwed = Math.round((ncWithholding - ncTax) * 100) / 100;

const totalRefundOrOwed = Math.round((fedRefundOrOwed + ncRefundOrOwed) * 100) / 100;
const reserveRec = totalRefundOrOwed < 0 ? Math.round(Math.abs(totalRefundOrOwed) * 1.10 * 100) / 100 : 0;
const netPayout = Math.round(Math.max(0, grossNIL - reserveRec) * 100) / 100;
const effectiveRate = grossIncome > 0 ? Math.round(((totalFedTax + ncTax) / grossIncome) * 10000) / 10000 : 0;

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
    ?, ?, 2024,
    ?, ?, ?, 0,
    3200, ?,
    ?, ?, ?, ?,
    ?, ?, 0,
    ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?,
    ?, ?, '[]'
  )`
).run(
  uuid(), sessionId,
  grossIncome, 8500, grossNIL,
  netSE,
  deductibleHalf, agi, stdDeduction, taxableIncome,
  fedTax, seTax,
  totalFedTax, totalFedPayments, fedRefundOrOwed,
  ncTaxableIncome, ncTax, ncWithholding, ncRefundOrOwed,
  totalRefundOrOwed, reserveRec, netPayout,
  effectiveRate, JSON.stringify([
    "Using dependent deduction for single",
    "NC state tax calculated at flat 4.50% rate",
    "Tax year 2024 rates and brackets used",
    "No itemized deductions considered",
    "Reserve includes 10% safety margin",
  ])
);

console.log(`✅ Demo session seeded successfully!`);
console.log(`   Session ID: ${sessionId}`);
console.log(`   Gross income: $${grossIncome.toLocaleString()}`);
console.log(`   Total tax: $${(totalFedTax + ncTax).toLocaleString()}`);
console.log(`   Refund/Owed: $${totalRefundOrOwed.toLocaleString()}`);
console.log(`\n   To view: navigate to /dashboard?session=${sessionId}`);

db.close();
