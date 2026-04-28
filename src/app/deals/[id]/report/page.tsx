import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, recommendationTone } from "@/components/Badge";
import { PrintButton } from "@/components/PrintButton";
import { StatCard } from "@/components/StatCard";
import { analyzeDeal } from "@/lib/analysis";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { getDeal } from "@/lib/deals";
import { dealToAnalysisInput } from "@/lib/mappers";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  const deal = await getDeal(id);

  if (!deal) {
    notFound();
  }

  const analysis = analyzeDeal(dealToAnalysisInput(deal));

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 print:max-w-none print:px-0">
      <div className="no-print mb-6 flex items-center justify-between gap-3">
        <Link className="text-sm font-semibold text-slate-600 hover:text-slate-950" href={`/deals/${deal.id}`}>
          Back to analysis
        </Link>
        <PrintButton />
      </div>

      <section className="print-card rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-emerald-600">FlipScope investor summary</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">{deal.propertyAddress}</h1>
            <p className="mt-2 text-lg text-slate-600">
              {deal.city}, {deal.stateProvince}, {deal.country}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
            <p className="mt-4 text-5xl font-bold text-slate-950">{analysis.dealScore}</p>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Deal score</p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Asking price" value={formatCurrency(deal.askingPrice)} />
          <StatCard label="ARV" value={formatCurrency(deal.estimatedArv ?? 0)} />
          <StatCard label="Rehab estimate" value={formatCurrency(analysis.rehabEstimate)} />
          <StatCard
            label="Projected profit"
            value={formatCurrency(analysis.projectedNetProfit)}
            tone={analysis.projectedNetProfit >= 25000 ? "positive" : "danger"}
          />
          <StatCard label="Total project cost" value={formatCurrency(analysis.totalProjectCost)} />
          <StatCard label="Max offer - 70%" value={formatCurrency(analysis.maxOffer70)} />
          <StatCard label="ROI" value={formatPercent(analysis.roi)} tone={analysis.roi >= 15 ? "positive" : "danger"} />
          <StatCard label="Break-even sale" value={formatCurrency(analysis.breakEvenSalePrice)} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-950">Property details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Beds / baths</dt>
                <dd className="font-semibold text-slate-900">{deal.beds ?? "-"} / {deal.baths ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Square footage</dt>
                <dd className="font-semibold text-slate-900">{deal.squareFootage ? formatNumber(deal.squareFootage) : "Missing"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Year built</dt>
                <dd className="font-semibold text-slate-900">{deal.yearBuilt ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Rehab level</dt>
                <dd className="font-semibold capitalize text-slate-900">{deal.rehabLevel.replace("_", " ")}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Financing</dt>
                <dd className="font-semibold capitalize text-slate-900">{deal.financingType.replace("_", " ")}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 p-5">
            <h2 className="text-lg font-bold text-slate-950">Risk flags</h2>
            {analysis.riskFlags.length ? (
              <ul className="mt-4 space-y-2">
                {analysis.riskFlags.map((flag) => (
                  <li key={flag.message} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className={`mt-1 h-2 w-2 rounded-full ${flag.severity === "high" ? "bg-rose-500" : "bg-amber-500"}`} />
                    <span>{flag.message}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-600">No major risk flags based on current assumptions.</p>
            )}
          </div>
        </div>

        {deal.notes ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-lg font-bold text-slate-950">Notes</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">{deal.notes}</p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
