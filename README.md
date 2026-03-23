# Huddle Wealth — AI Tax Estimation Demo

AI-powered tax intake, extraction, estimation, and preparer-handoff system for student-athletes with NIL income.

## What This Is

A demo-grade system that lets a student-athlete:

1. **Upload** tax documents (W-2, 1099-NEC, 1099-K, 1098-T)
2. **Extract** fields automatically using Claude Vision AI
3. **Classify** documents by form type
4. **Answer** follow-up questions needed for estimation
5. **Calculate** estimated federal + NC state tax (deterministic engine — no AI math)
6. **View** refund/owed amount, reserve recommendation, and net payout estimate
7. **Generate** a preparer-ready summary packet for CPA review

## What This Is NOT

- Not a tax filing system — no e-file capability
- Not a direct IRS submission tool
- Not a money movement or FBO platform
- Huddle is not the signing preparer — all estimates route to a licensed CPA

## Tech Stack

- **Frontend:** Next.js 15 (App Router) + React 19 + Tailwind CSS 4
- **Backend:** Next.js API Routes
- **AI:** Claude API (Anthropic SDK) — extraction and classification only
- **Tax Engine:** Deterministic TypeScript — no AI involved in calculations
- **Database:** SQLite (better-sqlite3)
- **PDF:** Print-to-PDF via browser (React-PDF available for future)

## Quick Start

```bash
# Install dependencies
npm install

# Set your API key
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

# Run development server
npm run dev

# (Optional) Seed demo data to skip upload/extraction
npx tsx seed/demo-session.ts
```

Then open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
app/                    Next.js pages and API routes
├── api/                API endpoints (upload, extract, calculate, etc.)
├── upload/             Document upload page
├── review/             Field review page
├── questionnaire/      Follow-up questions page
├── dashboard/          Tax estimate dashboard
└── packet/             Preparer-ready packet

tax-engine/             Deterministic tax calculation engine
├── federal.ts          Federal tax brackets and calculation
├── self-employment.ts  SE tax calculation
├── state-nc.ts         NC state tax (flat 4.5%)
├── credits.ts          Education credits (AOTC)
├── deductions.ts       Standard deduction logic
├── reserve.ts          Reserve and net payout calculation
└── index.ts            Main orchestrator

lib/                    Shared utilities
├── db.ts               SQLite database connection
├── claude.ts           Anthropic SDK client
├── extraction.ts       Document extraction service
└── utils.ts            Formatting helpers

prompts/                Claude extraction prompts
schemas/                Zod validation schemas
seed/                   Sample data for demo
db/                     Database schema
types/                  TypeScript type definitions
```

## Key Design Decisions

1. **AI does extraction, code does math.** Claude handles document reading and classification. Tax calculations are pure TypeScript functions — deterministic and auditable.

2. **CPA handoff is a feature, not a limitation.** The system explicitly routes to a licensed preparer. This is a compliance strength.

3. **SQLite for simplicity.** No cloud database needed for demo. Single file, zero config.

4. **Confidence scores on every field.** Low-confidence extractions are flagged for user review before calculations run.

5. **Audit trail built in.** Every action (upload, classify, extract, confirm, calculate) is logged.
