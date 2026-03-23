import { NextRequest, NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";
import { v4 as uuid } from "uuid";
import path from "path";
import fs from "fs";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const sessionId = formData.get("sessionId") as string;
  const file = formData.get("file") as File;

  if (!sessionId || !file) {
    return NextResponse.json({ error: "Missing sessionId or file" }, { status: 400 });
  }

  const db = getDb();
  const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  // Save file to uploads directory
  const docId = uuid();
  const ext = path.extname(file.name) || ".pdf";
  const filename = `${docId}${ext}`;
  const uploadDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const filePath = path.join(uploadDir, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(filePath, buffer);

  // Insert document record
  db.prepare(
    `INSERT INTO uploaded_documents (id, session_id, filename, file_path, mime_type, extraction_status)
     VALUES (?, ?, ?, ?, ?, 'pending')`
  ).run(docId, sessionId, file.name, filePath, file.type);

  logAuditEvent(sessionId, "document_uploaded", { docId, filename: file.name, mimeType: file.type });

  return NextResponse.json({ id: docId, filename: file.name, status: "pending" });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });

  const db = getDb();
  const docs = db.prepare(
    "SELECT id, filename, mime_type, form_type, classification_confidence, extraction_status FROM uploaded_documents WHERE session_id = ? ORDER BY upload_timestamp"
  ).all(sessionId);

  return NextResponse.json({ documents: docs });
}
