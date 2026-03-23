"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, Suspense } from "react";

interface FormInfo {
  form_type: string;
}

function QuestionnaireContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("session");
  const [submitting, setSubmitting] = useState(false);
  const [hasSEIncome, setHasSEIncome] = useState(false);

  const [answers, setAnswers] = useState({
    filing_status: "single",
    is_dependent: false,
    state_of_residence: "NC",
    has_business_expenses: false,
    business_expense_amount: 0,
    estimated_payments_made: 0,
    has_other_income: false,
    other_income_amount: 0,
    other_income_description: "",
  });

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/extract?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        const forms = (data.forms || []) as FormInfo[];
        setHasSEIncome(forms.some((f) => f.form_type === "1099-NEC" || f.form_type === "1099-K"));
      });
  }, [sessionId]);

  function update(field: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Save questionnaire
      await fetch("/api/questionnaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, ...answers }),
      });

      // Run tax calculation
      await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      router.push(`/dashboard?session=${sessionId}`);
    } catch {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">A Few More Questions</h1>
      <p className="text-muted-foreground mb-6">
        We need a few details to complete your tax estimate.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Filing Status */}
        <div>
          <label className="block text-sm font-medium mb-1.5">Filing Status</label>
          <select
            value={answers.filing_status}
            onChange={(e) => update("filing_status", e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          >
            <option value="single">Single</option>
            <option value="married_filing_jointly">Married Filing Jointly</option>
            <option value="head_of_household">Head of Household</option>
          </select>
        </div>

        {/* Dependency */}
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Can someone claim you as a dependent on their tax return?
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={answers.is_dependent === true}
                onChange={() => update("is_dependent", true)}
              />
              Yes
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={answers.is_dependent === false}
                onChange={() => update("is_dependent", false)}
              />
              No
            </label>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Most college student-athletes under 24 are claimed as dependents by their parents.
          </p>
        </div>

        {/* State */}
        <div>
          <label className="block text-sm font-medium mb-1.5">State of Residence</label>
          <select
            value={answers.state_of_residence}
            onChange={(e) => update("state_of_residence", e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          >
            <option value="NC">North Carolina</option>
            <option value="TX">Texas (no state income tax)</option>
            <option value="FL">Florida (no state income tax)</option>
            <option value="CA">California</option>
            <option value="NY">New York</option>
            <option value="OTHER">Other</option>
          </select>
          {answers.state_of_residence !== "NC" && (
            <p className="text-xs text-warning mt-1">
              Note: State tax estimate is only available for North Carolina in this demo.
            </p>
          )}
        </div>

        {/* Estimated Payments */}
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Estimated tax payments already made for 2024
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2 text-muted-foreground text-sm">$</span>
            <input
              type="number"
              min="0"
              step="1"
              value={answers.estimated_payments_made || ""}
              onChange={(e) => update("estimated_payments_made", Number(e.target.value) || 0)}
              className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm"
              placeholder="0"
            />
          </div>
        </div>

        {/* Business Expenses (conditional) */}
        {hasSEIncome && (
          <div className="rounded-lg border p-4 space-y-3">
            <label className="block text-sm font-medium">
              Did you have expenses related to your NIL activities?
            </label>
            <p className="text-xs text-muted-foreground">
              Examples: agent fees, travel for appearances, equipment, content creation costs
            </p>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={answers.has_business_expenses === true}
                  onChange={() => update("has_business_expenses", true)}
                />
                Yes
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={answers.has_business_expenses === false}
                  onChange={() => update("has_business_expenses", false)}
                />
                No
              </label>
            </div>
            {answers.has_business_expenses && (
              <div>
                <label className="block text-xs font-medium mb-1">Estimated total expenses</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-muted-foreground text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={answers.business_expense_amount || ""}
                    onChange={(e) => update("business_expense_amount", Number(e.target.value) || 0)}
                    className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm"
                    placeholder="0"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Other Income */}
        <div className="rounded-lg border p-4 space-y-3">
          <label className="block text-sm font-medium">
            Do you have income from other sources not shown in your uploaded documents?
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={answers.has_other_income === true}
                onChange={() => update("has_other_income", true)}
              />
              Yes
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                checked={answers.has_other_income === false}
                onChange={() => update("has_other_income", false)}
              />
              No
            </label>
          </div>
          {answers.has_other_income && (
            <div className="space-y-2">
              <input
                type="text"
                value={answers.other_income_description}
                onChange={(e) => update("other_income_description", e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                placeholder="Describe the income source"
              />
              <div className="relative">
                <span className="absolute left-3 top-2 text-muted-foreground text-sm">$</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={answers.other_income_amount || ""}
                  onChange={(e) => update("other_income_amount", Number(e.target.value) || 0)}
                  className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm"
                  placeholder="0"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {submitting ? "Calculating..." : "Calculate My Tax Estimate"}
        </button>
      </form>
    </div>
  );
}

export default function QuestionnairePage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <QuestionnaireContent />
    </Suspense>
  );
}
