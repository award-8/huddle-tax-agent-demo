"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import type { ExtractedForm, ConfidentField } from "@/types";

interface FormData {
  id: string;
  document_id: string;
  form_type: string;
  extracted_data: Record<string, ConfidentField>;
  flagged_fields: string[];
  user_confirmed: boolean;
}

const FIELD_LABELS: Record<string, string> = {
  employer_name: "Employer Name",
  employer_ein: "Employer EIN",
  employee_name: "Employee Name",
  employee_ssn_last4: "SSN (last 4)",
  wages_tips_compensation: "Wages (Box 1)",
  federal_tax_withheld: "Federal Tax Withheld",
  social_security_wages: "Social Security Wages",
  social_security_tax_withheld: "SS Tax Withheld",
  medicare_wages: "Medicare Wages",
  medicare_tax_withheld: "Medicare Tax Withheld",
  state: "State",
  state_wages: "State Wages",
  state_tax_withheld: "State Tax Withheld",
  payer_name: "Payer Name",
  payer_tin: "Payer TIN",
  nonemployee_compensation: "Nonemployee Compensation",
  platform_name: "Platform Name",
  gross_amount: "Gross Amount",
  number_of_transactions: "Number of Transactions",
  institution_name: "Institution Name",
  amounts_billed: "Tuition Billed (Box 1)",
  scholarships_grants: "Scholarships/Grants (Box 5)",
  adjustments_prior_year: "Prior Year Adjustments",
  student_name: "Student Name",
  state_income: "State Income",
  state_gross_amount: "State Gross Amount",
};

function ReviewPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("session");
  const [forms, setForms] = useState<FormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingField, setEditingField] = useState<{ formId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/extract?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        setForms(data.forms || []);
        setLoading(false);
      });
  }, [sessionId]);

  async function confirmForm(formId: string) {
    await fetch("/api/extract", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formId, sessionId, confirmed: true }),
    });
    setForms((prev) => prev.map((f) => (f.id === formId ? { ...f, user_confirmed: true } : f)));
  }

  async function saveFieldEdit(formId: string, field: string) {
    const form = forms.find((f) => f.id === formId);
    if (!form) return;

    const updatedData = { ...form.extracted_data };
    const isNumeric = typeof updatedData[field]?.value === "number" || !isNaN(Number(editValue));
    updatedData[field] = {
      value: isNumeric ? Number(editValue) : editValue,
      confidence: 1.0, // User-confirmed = full confidence
    };

    await fetch("/api/extract", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formId, sessionId, extractedData: updatedData }),
    });

    setForms((prev) =>
      prev.map((f) =>
        f.id === formId
          ? { ...f, extracted_data: updatedData, flagged_fields: f.flagged_fields.filter((ff) => ff !== field) }
          : f
      )
    );
    setEditingField(null);
  }

  const allConfirmed = forms.length > 0 && forms.every((f) => f.user_confirmed);

  if (loading) return <div className="text-center py-20">Loading extracted data...</div>;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Review Extracted Fields</h1>
      <p className="text-muted-foreground mb-6">
        Verify the data extracted from your documents. Fields highlighted in yellow need your attention.
      </p>

      {forms.map((form) => (
        <div key={form.id} className="mb-8 rounded-lg border overflow-hidden">
          <div className="flex items-center justify-between bg-muted px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{form.form_type}</span>
              {form.user_confirmed && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-success-light text-success">Confirmed</span>
              )}
            </div>
            {!form.user_confirmed && (
              <button
                onClick={() => confirmForm(form.id)}
                className="text-sm font-medium text-primary hover:underline"
              >
                Confirm All Fields
              </button>
            )}
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left px-4 py-2 font-medium text-muted-foreground">Field</th>
                <th className="text-left px-4 py-2 font-medium text-muted-foreground">Value</th>
                <th className="text-center px-4 py-2 font-medium text-muted-foreground">Confidence</th>
                <th className="text-right px-4 py-2 font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(form.extracted_data).map(([field, data]) => {
                const isFlagged = form.flagged_fields.includes(field);
                const isEditing = editingField?.formId === form.id && editingField?.field === field;
                return (
                  <tr key={field} className={`border-b ${isFlagged ? "bg-warning-light" : ""}`}>
                    <td className="px-4 py-2 font-medium">{FIELD_LABELS[field] || field}</td>
                    <td className="px-4 py-2">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveFieldEdit(form.id, field);
                            if (e.key === "Escape") setEditingField(null);
                          }}
                          className="border rounded px-2 py-1 w-full text-sm"
                          autoFocus
                        />
                      ) : data.value !== null ? (
                        typeof data.value === "number" ? (
                          data.value.toLocaleString("en-US", { minimumFractionDigits: 2 })
                        ) : (
                          String(data.value)
                        )
                      ) : (
                        <span className="text-danger italic">Not detected</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <ConfidenceBadge confidence={data.confidence} />
                    </td>
                    <td className="px-4 py-2 text-right">
                      {isEditing ? (
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => saveFieldEdit(form.id, field)} className="text-xs text-primary hover:underline">Save</button>
                          <button onClick={() => setEditingField(null)} className="text-xs text-muted-foreground hover:underline">Cancel</button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingField({ formId: form.id, field });
                            setEditValue(data.value !== null ? String(data.value) : "");
                          }}
                          className="text-xs text-primary hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      <div className="mt-8 text-center">
        <button
          onClick={() => router.push(`/questionnaire?session=${sessionId}`)}
          disabled={!allConfirmed}
          className="rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {allConfirmed ? "Continue to Questions" : "Confirm all forms to continue"}
        </button>
      </div>
    </div>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  let classes = "bg-success-light text-success";
  if (confidence < 0.4) classes = "bg-danger-light text-danger";
  else if (confidence < 0.7) classes = "bg-warning-light text-warning";

  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${classes}`}>{pct}%</span>;
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <ReviewPageContent />
    </Suspense>
  );
}
