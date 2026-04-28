"use client";

import { useFormStatus } from "react-dom";

type CompFormProps = {
  dealId: string;
  action: (dealId: string, formData: FormData) => void | Promise<void>;
};

const inputClass = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
      {pending ? "Adding..." : "Add comp"}
    </button>
  );
}

export function CompForm({ dealId, action }: CompFormProps) {
  return (
    <form action={action.bind(null, dealId)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold text-slate-950">Add comparable sale</h3>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700 md:col-span-2">
          Address
          <input name="address" required className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Sold price
          <input name="soldPrice" type="number" min="0" required className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Sold date
          <input name="soldDate" type="date" required className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Square feet
          <input name="squareFootage" type="number" min="0" required className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Distance (mi)
          <input name="distanceMiles" type="number" min="0" step="0.01" required className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Beds
          <input name="beds" type="number" min="0" className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Baths
          <input name="baths" type="number" min="0" step="0.5" className={inputClass} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Adjustments (+/-)
          <input name="adjustments" type="number" step="1000" defaultValue="0" className={inputClass} />
        </label>
      </div>
      <div className="mt-4">
        <SubmitButton />
      </div>
    </form>
  );
}
