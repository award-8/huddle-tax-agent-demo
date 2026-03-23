"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LandingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function startDemo() {
    setLoading(true);
    try {
      const res = await fetch("/api/session", { method: "POST" });
      const { sessionId } = await res.json();
      router.push(`/upload?session=${sessionId}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-2xl font-bold">
        H
      </div>
      <h1 className="text-4xl font-bold tracking-tight">
        AI-Powered Tax Estimation
      </h1>
      <h2 className="text-4xl font-bold tracking-tight text-primary">
        for Student-Athletes
      </h2>
      <p className="mt-4 max-w-lg text-lg text-muted-foreground">
        Upload your tax documents. Get an instant estimate. Hand off to a CPA — all in minutes.
      </p>

      <div className="mt-10 flex flex-col items-center gap-4">
        <button
          onClick={startDemo}
          disabled={loading}
          className="rounded-lg bg-primary px-8 py-3 text-lg font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? "Starting..." : "Start Demo"}
        </button>
        <p className="text-sm text-muted-foreground">
          No account required — this is a demo environment
        </p>
      </div>

      <div className="mt-16 grid max-w-2xl grid-cols-3 gap-8 text-sm">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground font-semibold">1</div>
          <p className="font-medium">Upload Documents</p>
          <p className="text-muted-foreground">W-2, 1099-NEC, 1099-K, 1098-T</p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground font-semibold">2</div>
          <p className="font-medium">AI Extraction</p>
          <p className="text-muted-foreground">Fields auto-extracted and verified</p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground font-semibold">3</div>
          <p className="font-medium">Tax Estimate</p>
          <p className="text-muted-foreground">Instant estimate + CPA handoff</p>
        </div>
      </div>

      <div className="mt-16 rounded-lg border border-warning/30 bg-warning-light px-6 py-4 text-sm text-warning max-w-lg">
        <strong>Demo Disclaimer:</strong> This is an estimation tool only. All results are preliminary
        and must be reviewed by a licensed tax professional before any filing decisions are made.
      </div>
    </div>
  );
}
