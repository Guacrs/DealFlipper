import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, recommendationTone } from "@/components/Badge";
import { PrintButton } from "@/components/PrintButton";
import { StatCard } from "@/components/StatCard";
import { analyzeDeal } from "@/lib/analysis";
import { getDealBundle } from "@/lib/deals";
import { formatCurrency, formatPercent } from "@/lib/format";
import { compsToUnderwritingInput, dealToUnderwritingInput, settingsToUnderwritingSettings } from "@/lib/mappers";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  const bundle = await getDealBundle(id);

  if (!bundle?.deal) {
    notFound();
  }

  const analysis = analyzeDeal(
    dealToUnderwritingInput(bundle.deal),
    settingsToUnderwritingSettings(bundle.settings),
    compsToUnderwritingInput(bundle.deal),
    bundle.market,
  );
  const property = bundle.deal.property;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 print:max-w-none print:px-0">
      <div className="no-print mb-6 flex items-center justify-between gap-3">
        <Link className="text-sm font-semibold text-slate-600 hover:text-slate-950" href={`/deals/${bundle.deal.id}`}>
          Back to deal
        </Link>
        <PrintButton />
      </div>

      <section className="print-card rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-emerald-600">Investment Summary</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">{property.address}</h1>
            <p className="mt-2 text-lg text-slate-600">
              {property.city}, {property.stateProvince} {property.postalCode}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
            <p className="mt-4 text-5xl font-bold text-slate-950">{analysis.dealScore}</p>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Deal score</p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Asking price" value={formatCurrency(bundle.deal.askingPrice)} />
          <StatCard label="Raw ARV range" value={`${formatCurrency(analysis.arvRange.low)} - ${formatCurrency(analysis.arvRange.high)}`} />
          <StatCard label="Liquidity ARV" value={formatCurrency(analysis.liquidityAdjustedArv)} />
          <StatCard label="Rehab estimate" value={formatCurrency(analysis.rehabEstimate)} />
          <StatCard label="Projected profit" value={formatCurrency(analysis.projectedNetProfit)} tone={analysis.projectedNetProfit >= bundle.settings.minimumProfit ? "positive" : "danger"} />
          <StatCard label="Total cost" value={formatCurrency(analysis.totalProjectCost)} />
          <StatCard label="Max offer" value={formatCurrency(analysis.summary.maxOffer)} />
          <StatCard label="ROI" value={formatPercent(analysis.roi)} />
          <StatCard label="Annualized ROI" value={formatPercent(analysis.annualizedROI)} />
          <StatCard label="Confidence" value={`${analysis.confidenceScore}/100`} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-950">Underwriting summary</h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">{analysis.underwritingSummary}</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Break-even sale</dt>
                <dd className="font-semibold">{formatCurrency(analysis.breakEvenSalePrice)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Monthly profit velocity</dt>
                <dd className="font-semibold">{formatCurrency(analysis.monthlyProfitVelocity)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Worst case profit</dt>
                <dd className="font-semibold">{formatCurrency(analysis.worstCaseProfit)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Risk score</dt>
                <dd className="font-semibold">{analysis.riskScore}/100</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">ARV confidence</dt>
                <dd className="font-semibold">{analysis.arvConfidenceLevel}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-950">Decision protection</h2>
            {analysis.hardStopReasons.length ? (
              <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                <p className="text-sm font-bold text-rose-800">Hard stops</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-rose-700">
                  {analysis.hardStopReasons.map((reason) => <li key={reason}>{reason}</li>)}
                </ul>
              </div>
            ) : null}
            {analysis.riskFlags.length ? (
              <ul className="mt-4 space-y-2">
                {analysis.riskFlags.map((flag) => (
                  <li key={flag.message} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className={`mt-1 h-2 w-2 rounded-full ${flag.severity === "high" ? "bg-rose-500" : flag.severity === "medium" ? "bg-amber-500" : "bg-slate-400"}`} />
                    <span>{flag.message}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-600">No major risk flags based on current assumptions.</p>
            )}
          </div>
        </div>

        {bundle.deal.notes ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-lg font-bold text-slate-950">Notes</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">{bundle.deal.notes}</p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
