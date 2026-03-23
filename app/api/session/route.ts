import { NextResponse } from "next/server";
import { getDb, logAuditEvent } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function POST() {
  const db = getDb();
  const sessionId = uuid();
  db.prepare("INSERT INTO sessions (id) VALUES (?)").run(sessionId);
  logAuditEvent(sessionId, "session_created");
  return NextResponse.json({ sessionId });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("id");
  if (!sessionId) return NextResponse.json({ error: "Missing session id" }, { status: 400 });

  const db = getDb();
  const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(sessionId);
  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
  return NextResponse.json(session);
}
