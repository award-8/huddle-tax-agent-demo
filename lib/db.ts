import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "huddle.db");
const SCHEMA_PATH = path.join(process.cwd(), "db", "schema.sql");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");

    // Initialize schema
    const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");
    db.exec(schema);
  }
  return db;
}

export function logAuditEvent(
  sessionId: string,
  eventType: string,
  eventData: Record<string, unknown> = {}
) {
  const db = getDb();
  const { v4: uuid } = require("uuid");
  db.prepare(
    `INSERT INTO audit_events (id, session_id, event_type, event_data) VALUES (?, ?, ?, ?)`
  ).run(uuid(), sessionId, eventType, JSON.stringify(eventData));
}
