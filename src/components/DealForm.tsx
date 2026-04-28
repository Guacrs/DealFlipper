"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useFormStatus } from "react-dom";
import type { DealRecord } from "@/lib/deals";

type DealFormProps = {
  deal?: DealRecord;
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const labelClass = "text-sm font-semibold text-slate-700";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving..." : label}
    </button>
  );
}

export function DealForm({ deal, action, submitLabel }: DealFormProps) {
  const defaults = useMemo(() => {
    const property = deal?.property;

    return {
      address: property?.address ?? "",
      city: property?.city ?? "",
      stateProvince: property?.stateProvince ?? "",
      postalCode: property?.postalCode ?? "",
      country: property?.country ?? "USA",
      squareFootage: property?.squareFootage ?? "",
      beds: property?.beds ?? "",
      baths: property?.baths ?? "",
      yearBuilt: property?.yearBuilt ?? "",
      askingPrice: deal?.askingPrice ?? "",
      estimatedArv: deal?.estimatedArv ?? "",
      rehabLevel: deal?.rehabLevel ?? "medium",
      manualRehabEstimate: deal?.manualRehabEstimate ?? "",
      expectedHoldingPeriodMonths: deal?.expectedHoldingPeriodMonths ?? 6,
      financingType: deal?.financingType ?? "hard_money",
      interestRate: deal?.interestRate ?? 12,
      loanPoints: deal?.loanPoints ?? 2,
      downPaymentPercentage: deal?.downPaymentPercentage ?? 20,
      status: deal?.pipelineStage ?? "Lead",
      notes: deal?.notes ?? "",
    };
  }, [deal]);

  return (
    <form action={action} className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-950">Property profile</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>
            Property address
            <input className={inputClass} name="address" required defaultValue={defaults.address} />
          </label>
          <label className={labelClass}>
            City
            <input className={inputClass} name="city" required defaultValue={defaults.city} />
          </label>
          <label className={labelClass}>
            State / province
            <input className={inputClass} name="stateProvince" required defaultValue={defaults.stateProvince} />
          </label>
          <label className={labelClass}>
            ZIP / postal code
            <input className={inputClass} name="postalCode" required defaultValue={defaults.postalCode} />
          </label>
          <label className={labelClass}>
            Country
            <input className={inputClass} name="country" required defaultValue={defaults.country} />
          </label>
          <label className={labelClass}>
            Square footage
            <input className={inputClass} name="squareFootage" type="number" min="0" defaultValue={defaults.squareFootage} />
          </label>
          <label className={labelClass}>
            Beds
            <input className={inputClass} name="beds" type="number" min="0" defaultValue={defaults.beds} />
          </label>
          <label className={labelClass}>
            Baths
            <input className={inputClass} name="baths" type="number" min="0" step="0.5" defaultValue={defaults.baths} />
          </label>
          <label className={labelClass}>
            Year built
            <input className={inputClass} name="yearBuilt" type="number" min="1800" defaultValue={defaults.yearBuilt} />
          </label>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-950">Underwriting assumptions</h2>
        <p className="mt-1 text-sm text-slate-500">Global defaults live in UserSettings; deal-level fields override only where necessary.</p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className={labelClass}>
            Asking price
            <input className={inputClass} name="askingPrice" type="number" min="0" required defaultValue={defaults.askingPrice} />
          </label>
          <label className={labelClass}>
            Analyst ARV override
            <input className={inputClass} name="estimatedArv" type="number" min="0" defaultValue={defaults.estimatedArv} />
          </label>
          <label className={labelClass}>
            Rehab level
            <select className={inputClass} name="rehabLevel" defaultValue={defaults.rehabLevel}>
              <option value="light">Light</option>
              <option value="medium">Medium</option>
              <option value="heavy">Heavy</option>
              <option value="gut">Gut</option>
            </select>
          </label>
          <label className={labelClass}>
            Manual rehab estimate override
            <input className={inputClass} name="manualRehabEstimate" type="number" min="0" defaultValue={defaults.manualRehabEstimate} />
          </label>
          <label className={labelClass}>
            Holding period (months)
            <input className={inputClass} name="expectedHoldingPeriodMonths" type="number" min="0" required defaultValue={defaults.expectedHoldingPeriodMonths} />
          </label>
          <label className={labelClass}>
            Pipeline status
            <select className={inputClass} name="status" defaultValue={defaults.status}>
              <option value="Lead">Lead</option>
              <option value="Analyzing">Analyzing</option>
              <option value="Offer">Offer</option>
              <option value="Closed">Closed</option>
              <option value="Passed">Passed</option>
            </select>
          </label>
          <label className={labelClass}>
            Financing type
            <select className={inputClass} name="financingType" defaultValue={defaults.financingType}>
              <option value="cash">Cash</option>
              <option value="hard_money">Hard money</option>
              <option value="private_loan">Private loan</option>
            </select>
          </label>
          <label className={labelClass}>
            Interest rate %
            <input className={inputClass} name="interestRate" type="number" min="0" step="0.01" required defaultValue={defaults.interestRate} />
          </label>
          <label className={labelClass}>
            Loan points %
            <input className={inputClass} name="loanPoints" type="number" min="0" step="0.01" required defaultValue={defaults.loanPoints} />
          </label>
          <label className={labelClass}>
            Down payment %
            <input className={inputClass} name="downPaymentPercentage" type="number" min="0" max="100" step="0.01" required defaultValue={defaults.downPaymentPercentage} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>
            Notes
            <textarea className={`${inputClass} min-h-32`} name="notes" defaultValue={defaults.notes} />
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton label={submitLabel} />
        <Link href="/" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
          Cancel
        </Link>
      </div>
    </form>
  );
}
