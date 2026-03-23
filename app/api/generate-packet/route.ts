import { NextRequest, NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();

  // Gather all data for the packet
  const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(sessionId);
  const documents = db.prepare(
    "SELECT * FROM uploaded_documents WHERE session_id = ?"
  ).all(sessionId);
  const forms = db.prepare(
    "SELECT * FROM extracted_forms WHERE session_id = ?"
  ).all(sessionId) as Array<{ extracted_data: string; flagged_fields: string; [key: string]: unknown }>;
  const questionnaire = db.prepare(
    "SELECT * FROM questionnaire_responses WHERE session_id = ? ORDER BY completed_at DESC LIMIT 1"
  ).get(sessionId);
  const estimate = db.prepare(
    "SELECT * FROM tax_estimates WHERE session_id = ? ORDER BY calculated_at DESC LIMIT 1"
  ).get(sessionId) as Record<string, unknown> | undefined;

  if (!estimate) {
    return NextResponse.json({ error: "No estimate found" }, { status: 404 });
  }

  const parsedForms = forms.map((f) => ({
    ...f,
    extracted_data: JSON.parse(f.extracted_data),
    flagged_fields: JSON.parse(f.flagged_fields),
  }));

  logAuditEvent(sessionId, "packet_generated");

  return NextResponse.json({
    session,
    documents,
    forms: parsedForms,
    questionnaire,
    estimate: {
      ...estimate,
      assumptions: JSON.parse(estimate.assumptions as string),
      warnings: JSON.parse(estimate.warnings as string),
    },
    generatedAt: new Date().toISOString(),
    disclaimer: "This is an AI-generated tax estimate for review purposes only. It is NOT a filed tax return. All figures must be verified by a licensed CPA or tax professional before any filing decisions are made.",
  });
}
