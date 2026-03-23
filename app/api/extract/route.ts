import { NextRequest, NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";
import { classifyDocument, extractDocument } from "@/lib/extraction";
import { v4 as uuid } from "uuid";
import fs from "fs";

export async function POST(request: NextRequest) {
  const { documentId, sessionId } = await request.json();

  if (!documentId || !sessionId) {
    return NextResponse.json({ error: "Missing documentId or sessionId" }, { status: 400 });
  }

  const db = getDb();
  const doc = db.prepare("SELECT * FROM uploaded_documents WHERE id = ? AND session_id = ?").get(documentId, sessionId) as {
    id: string;
    file_path: string;
    mime_type: string;
    form_type: string | null;
  } | undefined;

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  try {
    // Read file and convert to base64
    const fileBuffer = fs.readFileSync(doc.file_path);
    const base64 = fileBuffer.toString("base64");

    // Determine image mime type — for PDFs we'd convert to images,
    // but for demo we accept image uploads directly
    let imageMime = doc.mime_type;
    if (imageMime === "application/pdf") {
      // For demo purposes, treat as image/png if it's a PDF
      // In production, we'd use pdf-to-img conversion
      imageMime = "image/png";
    }

    // Step 1: Classify
    db.prepare("UPDATE uploaded_documents SET extraction_status = 'classifying' WHERE id = ?").run(documentId);
    logAuditEvent(sessionId, "classification_started", { documentId });

    const classification = await classifyDocument(base64, imageMime);

    db.prepare(
      "UPDATE uploaded_documents SET form_type = ?, classification_confidence = ?, extraction_status = 'extracting' WHERE id = ?"
    ).run(classification.formType, classification.confidence, documentId);

    logAuditEvent(sessionId, "classification_complete", {
      documentId,
      formType: classification.formType,
      confidence: classification.confidence,
    });

    if (classification.formType === "unknown") {
      db.prepare("UPDATE uploaded_documents SET extraction_status = 'failed' WHERE id = ?").run(documentId);
      return NextResponse.json({
        error: "Could not identify form type",
        classification,
      }, { status: 422 });
    }

    // Step 2: Extract
    const extraction = await extractDocument(base64, imageMime, classification.formType);

    const extractedFormId = uuid();
    db.prepare(
      `INSERT INTO extracted_forms (id, document_id, session_id, form_type, extracted_data, flagged_fields)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      extractedFormId,
      documentId,
      sessionId,
      classification.formType,
      JSON.stringify(extraction.data),
      JSON.stringify(extraction.flaggedFields)
    );

    db.prepare("UPDATE uploaded_documents SET extraction_status = 'extracted' WHERE id = ?").run(documentId);

    logAuditEvent(sessionId, "extraction_complete", {
      documentId,
      formType: classification.formType,
      flaggedFields: extraction.flaggedFields,
    });

    return NextResponse.json({
      id: extractedFormId,
      formType: classification.formType,
      confidence: classification.confidence,
      extractedData: extraction.data,
      flaggedFields: extraction.flaggedFields,
    });
  } catch (error) {
    db.prepare("UPDATE uploaded_documents SET extraction_status = 'failed' WHERE id = ?").run(documentId);
    logAuditEvent(sessionId, "extraction_failed", { documentId, error: String(error) });

    return NextResponse.json(
      { error: "Extraction failed", details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();
  const forms = db.prepare(
    "SELECT * FROM extracted_forms WHERE session_id = ? ORDER BY extracted_at"
  ).all(sessionId) as Array<{
    id: string;
    document_id: string;
    form_type: string;
    extracted_data: string;
    flagged_fields: string;
    user_confirmed: number;
  }>;

  const parsed = forms.map((f) => ({
    ...f,
    extracted_data: JSON.parse(f.extracted_data),
    flagged_fields: JSON.parse(f.flagged_fields),
    user_confirmed: Boolean(f.user_confirmed),
  }));

  return NextResponse.json({ forms: parsed });
}

// PATCH - update extracted data (user edits) and confirm
export async function PATCH(request: NextRequest) {
  const { formId, sessionId, extractedData, confirmed } = await request.json();

  if (!formId || !sessionId) {
    return NextResponse.json({ error: "Missing formId or sessionId" }, { status: 400 });
  }

  const db = getDb();

  if (extractedData) {
    db.prepare("UPDATE extracted_forms SET extracted_data = ? WHERE id = ? AND session_id = ?")
      .run(JSON.stringify(extractedData), formId, sessionId);
  }

  if (confirmed !== undefined) {
    db.prepare("UPDATE extracted_forms SET user_confirmed = ? WHERE id = ? AND session_id = ?")
      .run(confirmed ? 1 : 0, formId, sessionId);
  }

  logAuditEvent(sessionId, "form_updated", { formId, confirmed });

  return NextResponse.json({ success: true });
}
