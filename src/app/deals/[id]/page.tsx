import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, recommendationTone, scoreTone } from "@/components/Badge";
import { StatCard } from "@/components/StatCard";
import { analyzeDeal } from "@/lib/analysis";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { getDeal } from "@/lib/deals";
import { dealToAnalysisInput } from "@/lib/mappers";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function DealAnalysisPage({ params }: PageProps) {
  const { id } = await params;
  const deal = await getDeal(id);

  if (!deal) {
    notFound();
  }

  const analysis = analyzeDeal(dealToAnalysisInput(deal));
  const scoreBadgeTone = scoreTone(analysis.dealScore);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
            Back to dashboard
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{deal.propertyAddress}</h1>
          <p className="mt-1 text-slate-600">
            {deal.city}, {deal.stateProvince}, {deal.country} • {formatNumber(deal.squareFootage ?? 0)} sqft • {deal.beds ?? "-"} beds /{" "}
            {deal.baths ?? "-"} baths
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
          <Badge tone={scoreBadgeTone}>Score {analysis.dealScore}/100</Badge>
          <Link className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800" href={`/deals/${deal.id}/report`}>
            Print report
          </Link>
          <Link className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white" href={`/deals/${deal.id}/edit`}>
            Edit
          </Link>
        </div>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Projected profit" value={formatCurrency(analysis.projectedNetProfit)} tone={analysis.projectedNetProfit >= 25000 ? "positive" : "danger"} />
        <StatCard label="ROI" value={formatPercent(analysis.roi)} tone={analysis.roi >= 15 ? "positive" : "danger"} />
        <StatCard label="Total project cost" value={formatCurrency(analysis.totalProjectCost)} />
        <StatCard label="Break-even sale price" value={formatCurrency(analysis.breakEvenSalePrice)} />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Project cost analysis</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[
              ["Asking price", deal.askingPrice],
              ["Rehab estimate", analysis.rehabEstimate],
              ["Contingency", analysis.contingencyCosts],
              ["Closing costs", analysis.closingCosts],
              ["Holding costs", analysis.holdingCosts],
              ["Financing costs", analysis.financingCosts],
              ["Selling costs", analysis.sellingCosts],
              ["Total project cost", analysis.totalProjectCost],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-bold text-slate-950">{formatCurrency(Number(value))}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            Rehab model: {deal.rehabLevel.replace("_", " ")} at {formatCurrency(analysis.baseRehabEstimate)} base, region multiplier{" "}
            {analysis.regionMultiplier.toFixed(2)}x.
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Risk flags</h2>
          {analysis.riskFlags.length > 0 ? (
            <ul className="mt-5 space-y-3">
              {analysis.riskFlags.map((flag) => (
                <li key={flag.message} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-sm">
                  <Badge tone={flag.severity === "high" ? "red" : "yellow"}>{flag.severity}</Badge>
                  <span className="pt-1 text-slate-700">{flag.message}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-700">No major risk flags detected.</p>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">ARV offer ranges</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <StatCard label="65% ARV max offer" value={formatCurrency(analysis.maxOffer65)} tone={deal.askingPrice <= analysis.maxOffer65 ? "positive" : "danger"} />
          <StatCard label="70% ARV max offer" value={formatCurrency(analysis.maxOffer70)} tone={deal.askingPrice <= analysis.maxOffer70 ? "positive" : "danger"} />
          <StatCard label="75% ARV max offer" value={formatCurrency(analysis.maxOffer75)} tone={deal.askingPrice <= analysis.maxOffer75 ? "positive" : "warning"} />
        </div>
      </section>
    </main>
  );
}
