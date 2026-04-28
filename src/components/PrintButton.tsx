"use client";

export function PrintButton() {
  return (
    <button
      className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
      type="button"
      onClick={() => window.print()}
    >
      Print summary
    </button>
  );
}
