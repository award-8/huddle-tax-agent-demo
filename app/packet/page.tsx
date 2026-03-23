"use client";

import { useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { formatCurrency, formatPercent } from "@/lib/utils";

interface PacketData {
  session: { id: string; created_at: string };
  documents: Array<{ filename: string; form_type: string }>;
  forms: Array<{ form_type: string; extracted_data: Record<string, { value: unknown; confidence: number }>; flagged_fields: string[] }>;
  questionnaire: {
    filing_status: string;
    is_dependent: number;
    state_of_residence: string;
    business_expense_amount: number;
    estimated_payments_made: number;
  };
  estimate: {
    gross_income: number;
    w2_wages: number;
    self_employment_income: number;
    other_income: number;
    business_expenses: number;
    agi: number;
    standard_deduction: number;
    taxable_income: number;
    federal_income_tax: number;
    self_employment_tax: number;
    education_credits: number;
    total_federal_tax: number;
    total_federal_payments: number;
    federal_refund_or_owed: number;
    nc_tax: number;
    nc_withholding: number;
    nc_refund_or_owed: number;
    total_refund_or_owed: number;
    reserve_recommendation: number;
    net_payout_estimate: number;
    effective_tax_rate: number;
    assumptions: string[];
    warnings: string[];
  };
  disclaimer: string;
  generatedAt: string;
}

function PacketContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session");
  const [packet, setPacket] = useState<PacketData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/generate-packet?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) setPacket(data);
        setLoading(false);
      });
  }, [sessionId]);

  if (loading) return <div className="text-center py-20">Generating preparer packet...</div>;
  if (!packet) return <div className="text-center py-20 text-danger">Could not generate packet.</div>;

  const est = packet.estimate;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Preparer-Ready Packet</h1>
          <p className="text-sm text-muted-foreground">Generated {new Date(packet.generatedAt).toLocaleString()}</p>
        </div>
        <button
          onClick={() => window.print()}
          className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Print / Save PDF
        </button>
      </div>

      {/* Print-friendly packet */}
      <div className="space-y-6 print:space-y-4" id="packet">
        {/* Header */}
        <div className="rounded-lg border p-6 print:border-black">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Huddle Wealth</h2>
              <p className="text-sm text-muted-foreground">AI Tax Estimation — Preparer Review Packet</p>
            </div>
            <div className="text-right text-sm">
              <p>Session: {packet.session.id.slice(0, 8)}...</p>
              <p>Tax Year: 2024</p>
              <p className="font-semibold text-accent-foreground">FOR CPA REVIEW ONLY</p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-lg border border-warning/50 bg-warning-light p-4 text-sm">
          <strong>Important:</strong> {packet.disclaimer}
        </div>

        {/* Document Inventory */}
        <div className="rounded-lg border">
          <div className="px-4 py-3 bg-muted font-semibold text-sm">Document Inventory</div>
          <div className="p-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-1 font-medium">Filename</th>
                  <th className="text-left py-1 font-medium">Form Type</th>
                </tr>
              </thead>
              <tbody>
                {packet.documents.map((doc, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-1.5">{doc.filename}</td>
                    <td className="py-1.5">{doc.form_type || "N/A"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Taxpayer Information */}
        <div className="rounded-lg border">
          <div className="px-4 py-3 bg-muted font-semibold text-sm">Taxpayer Information</div>
          <div className="p-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Filing Status:</span>{" "}
              <strong>{packet.questionnaire.filing_status.replace(/_/g, " ")}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Dependent:</span>{" "}
              <strong>{packet.questionnaire.is_dependent ? "Yes" : "No"}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">State:</span>{" "}
              <strong>{packet.questionnaire.state_of_residence}</strong>
            </div>
            <div>
              <span className="text-muted-foreground">Estimated Payments:</span>{" "}
              <strong>{formatCurrency(packet.questionnaire.estimated_payments_made)}</strong>
            </div>
          </div>
        </div>

        {/* Extracted Data Summary */}
        {packet.forms.map((form, i) => (
          <div key={i} className="rounded-lg border">
            <div className="px-4 py-3 bg-muted font-semibold text-sm">
              {form.form_type} — Extracted Data
              {form.flagged_fields.length > 0 && (
                <span className="ml-2 text-xs text-warning font-normal">
                  ({form.flagged_fields.length} fields flagged for review)
                </span>
              )}
            </div>
            <div className="p-4">
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(form.extracted_data).map(([key, field]) => (
                    <tr key={key} className={`border-b last:border-0 ${form.flagged_fields.includes(key) ? "bg-warning-light" : ""}`}>
                      <td className="py-1.5 text-muted-foreground">{key.replace(/_/g, " ")}</td>
                      <td className="py-1.5 font-medium">
                        {field.value !== null ? String(field.value) : "—"}
                      </td>
                      <td className="py-1.5 text-right text-xs text-muted-foreground">
                        {Math.round(field.confidence * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

        {/* Tax Estimate Summary */}
        <div className="rounded-lg border">
          <div className="px-4 py-3 bg-muted font-semibold text-sm">Tax Estimate Worksheet</div>
          <div className="p-4 space-y-1 text-sm">
            <SummaryRow label="W-2 Wages" value={formatCurrency(est.w2_wages)} />
            <SummaryRow label="Self-Employment Income" value={formatCurrency(est.self_employment_income)} />
            {est.business_expenses > 0 && <SummaryRow label="Business Expenses" value={`(${formatCurrency(est.business_expenses)})`} />}
            {est.other_income > 0 && <SummaryRow label="Other Income" value={formatCurrency(est.other_income)} />}
            <SummaryRow label="Gross Income" value={formatCurrency(est.gross_income)} bold />
            <div className="my-2 border-t" />
            <SummaryRow label="Adjusted Gross Income" value={formatCurrency(est.agi)} />
            <SummaryRow label="Standard Deduction" value={`(${formatCurrency(est.standard_deduction)})`} />
            <SummaryRow label="Taxable Income" value={formatCurrency(est.taxable_income)} bold />
            <div className="my-2 border-t" />
            <SummaryRow label="Federal Income Tax" value={formatCurrency(est.federal_income_tax)} />
            <SummaryRow label="Self-Employment Tax" value={formatCurrency(est.self_employment_tax)} />
            {est.education_credits > 0 && <SummaryRow label="Education Credit" value={`(${formatCurrency(est.education_credits)})`} />}
            <SummaryRow label="Total Federal Tax" value={formatCurrency(est.total_federal_tax)} bold />
            <SummaryRow label="Total Payments" value={formatCurrency(est.total_federal_payments)} />
            <SummaryRow
              label={est.federal_refund_or_owed >= 0 ? "Federal Refund" : "Federal Owed"}
              value={formatCurrency(Math.abs(est.federal_refund_or_owed))}
              bold
            />
            {est.nc_tax > 0 && (
              <>
                <div className="my-2 border-t" />
                <SummaryRow label="NC State Tax" value={formatCurrency(est.nc_tax)} />
                <SummaryRow label="NC Withholding" value={formatCurrency(est.nc_withholding)} />
                <SummaryRow
                  label={est.nc_refund_or_owed >= 0 ? "NC Refund" : "NC Owed"}
                  value={formatCurrency(Math.abs(est.nc_refund_or_owed))}
                  bold
                />
              </>
            )}
            <div className="my-2 border-t border-t-2" />
            <SummaryRow
              label="TOTAL REFUND / (OWED)"
              value={est.total_refund_or_owed >= 0 ? formatCurrency(est.total_refund_or_owed) : `(${formatCurrency(Math.abs(est.total_refund_or_owed))})`}
              bold
            />
            <SummaryRow label="Effective Tax Rate" value={formatPercent(est.effective_tax_rate)} />
          </div>
        </div>

        {/* Reserve Recommendation */}
        {est.reserve_recommendation > 0 && (
          <div className="rounded-lg border border-primary/30 p-4">
            <h3 className="font-semibold text-sm mb-2">Reserve Recommendation</h3>
            <SummaryRow label="Recommended Tax Reserve" value={formatCurrency(est.reserve_recommendation)} bold />
            <SummaryRow label="Estimated Net NIL Payout" value={formatCurrency(est.net_payout_estimate)} bold />
            <p className="text-xs text-muted-foreground mt-2">Reserve includes a 10% safety margin above estimated tax liability.</p>
          </div>
        )}

        {/* Items for CPA Review */}
        <div className="rounded-lg border border-danger/30">
          <div className="px-4 py-3 bg-danger-light font-semibold text-sm text-danger">Items for CPA Review</div>
          <div className="p-4 text-sm space-y-2">
            <p>The following items require review by a licensed CPA before filing:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Verify all extracted document amounts against original forms</li>
              <li>Confirm filing status and dependency determination</li>
              <li>Review self-employment expense deductions for legitimacy</li>
              <li>Verify education credit eligibility (enrollment status, etc.)</li>
              <li>Determine if estimated tax penalty applies</li>
              <li>Assess need for additional state filings</li>
              {est.warnings.map((w, i) => (
                <li key={i} className="text-warning">{w}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Assumptions */}
        <div className="rounded-lg border p-4 text-xs text-muted-foreground">
          <h3 className="font-semibold text-foreground text-sm mb-2">Assumptions</h3>
          <ul className="space-y-0.5">
            {est.assumptions.map((a, i) => <li key={i}>• {a}</li>)}
          </ul>
        </div>

        {/* Final disclaimer */}
        <div className="text-center py-6 text-xs text-muted-foreground border-t">
          <p className="font-semibold">NOT A FILED TAX RETURN</p>
          <p>This document was generated by Huddle Wealth AI Tax Estimation for CPA review purposes.</p>
          <p>Huddle Wealth is not the signing preparer. All figures require independent verification.</p>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-0.5 ${bold ? "font-semibold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

export default function PacketPage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <PacketContent />
    </Suspense>
  );
}
