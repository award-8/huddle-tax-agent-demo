import { NextRequest, NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { sessionId, ...answers } = body;

  if (!sessionId) {
    return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
  }

  const db = getDb();

  const id = uuid();
  db.prepare(
    `INSERT INTO questionnaire_responses (
      id, session_id, filing_status, is_dependent, state_of_residence,
      has_business_expenses, business_expense_amount,
      estimated_payments_made,
      has_other_income, other_income_amount, other_income_description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    sessionId,
    answers.filing_status || "single",
    answers.is_dependent ? 1 : 0,
    answers.state_of_residence || "NC",
    answers.has_business_expenses ? 1 : 0,
    answers.business_expense_amount || 0,
    answers.estimated_payments_made || 0,
    answers.has_other_income ? 1 : 0,
    answers.other_income_amount || 0,
    answers.other_income_description || ""
  );

  db.prepare("UPDATE sessions SET status = 'questionnaire' WHERE id = ?").run(sessionId);
  logAuditEvent(sessionId, "questionnaire_completed", { id });

  return NextResponse.json({ success: true, id });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();
  const response = db.prepare(
    "SELECT * FROM questionnaire_responses WHERE session_id = ? ORDER BY completed_at DESC LIMIT 1"
  ).get(sessionId);

  return NextResponse.json({ response: response || null });
}
