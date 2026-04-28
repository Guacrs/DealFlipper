import Link from "next/link";
import { getSettings } from "@/lib/deals";
import { formatCurrency, formatPercent } from "@/lib/format";

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
        Back to dashboard
      </Link>
      <div className="mt-3 rounded-3xl bg-slate-950 p-8 text-white">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">User settings</p>
        <h1 className="mt-3 text-3xl font-bold">Underwriting assumptions</h1>
        <p className="mt-3 max-w-2xl text-slate-300">
          V1 stores these defaults locally and feeds every calculation. This shape is ready for a future editable SaaS settings screen.
        </p>
      </div>

      <section className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-950">Rehab rates</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Light" value={`${formatCurrency(settings.rehabLightPerSqft)}/sqft`} />
            <Row label="Medium" value={`${formatCurrency(settings.rehabMediumPerSqft)}/sqft`} />
            <Row label="Heavy" value={`${formatCurrency(settings.rehabHeavyPerSqft)}/sqft`} />
            <Row label="Gut" value={`${formatCurrency(settings.rehabGutPerSqft)}/sqft`} />
          </dl>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-950">Targets and costs</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Target ROI" value={formatPercent(settings.targetRoiPercent)} />
            <Row label="Minimum profit" value={formatCurrency(settings.minimumProfit)} />
            <Row label="Holding cost" value={`${formatCurrency(settings.monthlyHoldingCost)}/mo`} />
            <Row label="Contingency" value={formatPercent(settings.defaultContingencyPercent)} />
          </dl>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-950">ARV offer rules</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {settings.arvRulePercentages.split(",").map((rule) => (
              <span key={rule} className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                {rule.trim()}%
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-950">Financing</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Hard money rate" value={formatPercent(settings.hardMoneyInterestRate)} />
            <Row label="Hard money points" value={formatPercent(settings.hardMoneyPoints)} />
            <Row label="Private loan rate" value={formatPercent(settings.privateLoanInterestRate)} />
            <Row label="Default down payment" value={formatPercent(settings.defaultDownPaymentPercent)} />
          </dl>
        </div>
      </section>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-bold text-slate-950">{value}</dd>
    </div>
  );
}
