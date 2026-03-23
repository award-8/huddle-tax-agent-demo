"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import type { TaxEstimate } from "@/types";

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("session");
  const [estimate, setEstimate] = useState<TaxEstimate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/calculate?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) setEstimate(data as TaxEstimate);
        setLoading(false);
      });
  }, [sessionId]);

  if (loading) return <div className="text-center py-20">Loading your estimate...</div>;
  if (!estimate) return <div className="text-center py-20 text-danger">No estimate found. Please complete the previous steps.</div>;

  const isRefund = estimate.total_refund_or_owed > 0;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Status banner */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Tax Estimate Dashboard</h1>
          <p className="text-sm text-muted-foreground">Tax Year 2024 — AI Estimate</p>
        </div>
        <span className="text-xs px-3 py-1.5 rounded-full bg-accent text-accent-foreground font-medium">
          Pending CPA Review
        </span>
      </div>

      {/* Top cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Income</p>
          <p className="text-2xl font-bold mt-1">{formatCurrency(estimate.gross_income)}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Estimated Tax</p>
          <p className="text-2xl font-bold mt-1">{formatCurrency(estimate.total_federal_tax + estimate.nc_tax)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Effective rate: {formatPercent(estimate.effective_tax_rate)}
          </p>
        </div>
        <div className={`rounded-lg border p-4 ${isRefund ? "bg-success-light" : "bg-danger-light"}`}>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
            {isRefund ? "Estimated Refund" : "Estimated Amount Owed"}
          </p>
          <p className={`text-2xl font-bold mt-1 ${isRefund ? "text-success" : "text-danger"}`}>
            {formatCurrency(Math.abs(estimate.total_refund_or_owed))}
          </p>
        </div>
      </div>

      {/* Income Breakdown */}
      <div className="rounded-lg border mb-6">
        <div className="px-4 py-3 bg-muted font-semibold text-sm">Income Breakdown</div>
        <div className="divide-y">
          <Row label="W-2 Wages" value={estimate.w2_wages} />
          <Row label="Self-Employment Income (NIL)" value={estimate.self_employment_income} />
          {estimate.business_expenses > 0 && (
            <Row label="Business Expenses" value={-estimate.business_expenses} />
          )}
          {estimate.other_income > 0 && (
            <Row label="Other Income" value={estimate.other_income} />
          )}
          <Row label="Gross Income" value={estimate.gross_income} bold />
        </div>
      </div>

      {/* Federal Tax Calculation */}
      <div className="rounded-lg border mb-6">
        <div className="px-4 py-3 bg-muted font-semibold text-sm">Federal Tax Calculation</div>
        <div className="divide-y">
          <Row label="Adjusted Gross Income" value={estimate.agi} />
          <Row label="Standard Deduction" value={-estimate.standard_deduction} />
          <Row label="Federal Taxable Income" value={estimate.taxable_income} bold />
          <Row label="Federal Income Tax" value={estimate.federal_income_tax} />
          {estimate.self_employment_tax > 0 && (
            <Row label="Self-Employment Tax" value={estimate.self_employment_tax} />
          )}
          {estimate.education_credits > 0 && (
            <Row label="Education Credit (AOTC)" value={-estimate.education_credits} />
          )}
          <Row label="Total Federal Tax" value={estimate.total_federal_tax} bold />
          <Row label="Total Payments & Withholding" value={estimate.total_federal_payments} />
          <Row
            label={estimate.federal_refund_or_owed >= 0 ? "Federal Refund" : "Federal Amount Owed"}
            value={Math.abs(estimate.federal_refund_or_owed)}
            bold
            highlight={estimate.federal_refund_or_owed >= 0 ? "success" : "danger"}
          />
        </div>
      </div>

      {/* NC State Tax */}
      {estimate.nc_tax > 0 && (
        <div className="rounded-lg border mb-6">
          <div className="px-4 py-3 bg-muted font-semibold text-sm">North Carolina State Tax</div>
          <div className="divide-y">
            <Row label="NC Taxable Income" value={estimate.nc_taxable_income} />
            <Row label="NC Tax (4.5%)" value={estimate.nc_tax} />
            <Row label="NC Withholding" value={estimate.nc_withholding} />
            <Row
              label={estimate.nc_refund_or_owed >= 0 ? "NC Refund" : "NC Amount Owed"}
              value={Math.abs(estimate.nc_refund_or_owed)}
              bold
              highlight={estimate.nc_refund_or_owed >= 0 ? "success" : "danger"}
            />
          </div>
        </div>
      )}

      {/* Reserve Recommendation */}
      {estimate.reserve_recommendation > 0 && (
        <div className="rounded-lg border border-primary/30 bg-accent mb-6 p-5">
          <h3 className="font-semibold text-accent-foreground mb-3">Reserve Recommendation</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Recommended Reserve</p>
              <p className="text-xl font-bold text-accent-foreground">{formatCurrency(estimate.reserve_recommendation)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Includes 10% safety margin</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Estimated Net from NIL</p>
              <p className="text-xl font-bold text-accent-foreground">{formatCurrency(estimate.net_payout_estimate)}</p>
              <p className="text-xs text-muted-foreground mt-0.5">After tax reserve</p>
            </div>
          </div>
        </div>
      )}

      {/* Warnings */}
      {estimate.warnings && estimate.warnings.length > 0 && (
        <div className="rounded-lg border border-warning/30 bg-warning-light p-4 mb-6">
          <h3 className="font-semibold text-warning text-sm mb-2">Notices</h3>
          <ul className="text-sm text-warning space-y-1">
            {estimate.warnings.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Assumptions */}
      <div className="rounded-lg border p-4 mb-8">
        <h3 className="font-semibold text-sm mb-2">Assumptions & Limitations</h3>
        <ul className="text-xs text-muted-foreground space-y-1">
          {estimate.assumptions.map((a, i) => (
            <li key={i}>• {a}</li>
          ))}
        </ul>
      </div>

      {/* Disclaimer */}
      <div className="rounded-lg border border-border bg-muted p-4 mb-8 text-xs text-muted-foreground">
        <strong>Disclaimer:</strong> This is an AI-generated estimate for informational purposes only.
        It is not a filed tax return. All figures must be reviewed and verified by a licensed CPA
        or tax professional before any filing decisions are made. Huddle Wealth is not the signing preparer.
      </div>

      {/* CTA */}
      <div className="text-center">
        <button
          onClick={() => router.push(`/packet?session=${sessionId}`)}
          className="rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Generate Preparer Packet
        </button>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold = false,
  highlight,
}: {
  label: string;
  value: number;
  bold?: boolean;
  highlight?: "success" | "danger";
}) {
  let valueClass = "";
  if (highlight === "success") valueClass = "text-success";
  else if (highlight === "danger") valueClass = "text-danger";

  return (
    <div className={`flex justify-between px-4 py-2 text-sm ${bold ? "font-semibold" : ""}`}>
      <span>{label}</span>
      <span className={valueClass}>{formatCurrency(value)}</span>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
