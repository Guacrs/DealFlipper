import Link from "next/link";
import { notFound } from "next/navigation";
import { addComparableSale } from "@/app/actions";
import { Badge, recommendationTone, scoreTone } from "@/components/Badge";
import { CompForm } from "@/components/CompForm";
import { StatCard } from "@/components/StatCard";
import { deriveActionLabel } from "@/lib/actionLayer";
import { analyzeDeal } from "@/lib/analysis";
import { getDeal, getSettings } from "@/lib/deals";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { compsToUnderwritingInput, dealToUnderwritingInput, marketToUnderwritingInput, settingsToUnderwritingSettings } from "@/lib/mappers";

type PageProps = {
  params: Promise<{ id: string }>;
};

const tabClass = "rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700";

export default async function DealAnalysisPage({ params }: PageProps) {
  const { id } = await params;
  const [deal, settings] = await Promise.all([getDeal(id), getSettings()]);

  if (!deal) {
    notFound();
  }

  const underwritingSettings = settingsToUnderwritingSettings(settings);
  const market = await marketToUnderwritingInput(deal);
  const analysis = analyzeDeal(dealToUnderwritingInput(deal), underwritingSettings, compsToUnderwritingInput(deal), market);
  const actionLabel = deriveActionLabel(analysis);
  const cta = actionLabel === "Call"
    ? { label: "Call Seller", tone: "bg-emerald-600 hover:bg-emerald-500" }
    : actionLabel === "Offer"
      ? { label: "Make Offer", tone: "bg-sky-600 hover:bg-sky-500" }
      : actionLabel === "Review"
        ? { label: "Review Info", tone: "bg-amber-600 hover:bg-amber-500" }
        : { label: "Pass Deal", tone: "bg-rose-600 hover:bg-rose-500" };
  const property = deal.property;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
            Back to dashboard
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{property.address}</h1>
          <p className="mt-1 text-slate-600">
            {property.city}, {property.stateProvince} {property.postalCode} • {formatNumber(property.squareFootage ?? 0)} sqft •{" "}
            {property.beds ?? "-"} beds / {property.baths ?? "-"} baths
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
            Action: {actionLabel}
          </Badge>
          <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
          <Badge tone={scoreTone(analysis.dealScore)}>Deal {analysis.dealScore}/100</Badge>
          <Badge tone={scoreTone(analysis.confidenceScore)}>Confidence {analysis.confidenceScore}/100</Badge>
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold text-white ${cta.tone}`}
          >
            {cta.label}
          </button>
          <Link className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800" href={`/deals/${deal.id}/report`}>
            Investment Summary
          </Link>
          <Link className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white" href={`/deals/${deal.id}/edit`}>
            Edit
          </Link>
        </div>
      </div>

      <nav className="mt-8 flex flex-wrap gap-2">
        {["Overview", "Underwriting", "Comps", "Risks", "Notes"].map((tab) => (
          <a key={tab} href={`#${tab.toLowerCase()}`} className={tabClass}>
            {tab}
          </a>
        ))}
      </nav>

      <section id="overview" className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Projected profit" value={formatCurrency(analysis.projectedNetProfit)} tone={analysis.projectedNetProfit >= settings.minimumProfit ? "positive" : "danger"} />
        <StatCard label="ROI" value={formatPercent(analysis.roi)} tone={analysis.roi >= settings.targetRoiPercent ? "positive" : "danger"} />
        <StatCard label="Safe max offer" value={formatCurrency(analysis.confidenceAdjustedMaxOffer)} tone={deal.askingPrice <= analysis.confidenceAdjustedMaxOffer ? "positive" : "danger"} />
        <StatCard label="Risk score" value={`${analysis.riskScore}/100`} tone={analysis.riskScore <= 45 ? "positive" : analysis.riskScore <= 65 ? "warning" : "danger"} />
        <StatCard label="ARV confidence" value={`${analysis.arvConfidenceLevel} (${analysis.confidenceScore}/100)`} />
      </section>

      {(analysis.hardStopReasons.length > 0 || analysis.warningReasons.length > 0) ? (
        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6">
            <h2 className="text-lg font-bold text-rose-950">Hard stops</h2>
            {analysis.hardStopReasons.length ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-rose-800">
                {analysis.hardStopReasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-rose-700">No hard stops triggered.</p>
            )}
          </div>
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-lg font-bold text-amber-950">Warnings</h2>
            {analysis.warningReasons.length ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-800">
                {analysis.warningReasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-amber-700">No warning rules triggered.</p>
            )}
          </div>
        </section>
      ) : null}

      <section id="underwriting" className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Underwriting summary</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[
              ["Asking price", deal.askingPrice],
              ["Raw ARV", analysis.rawArv],
              ["Liquidity-adjusted ARV", analysis.liquidityAdjustedArv],
              ["Rehab estimate", analysis.rehabEstimate],
              ["Closing costs", analysis.closingCosts],
              ["Holding costs", analysis.holdingCosts],
              ["Financing costs", analysis.financingCosts],
              ["Selling costs", analysis.sellingCosts],
              ["Total project cost", analysis.totalProjectCost],
              ["Annualized ROI", analysis.annualizedROI],
              ["Monthly profit velocity", analysis.monthlyProfitVelocity],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-bold text-slate-950">
                  {String(label).includes("ROI") ? formatPercent(Number(value)) : formatCurrency(Number(value))}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            {analysis.underwritingSummary}
            {analysis.liquidityAdjustmentReasons.length ? (
              <p className="mt-2">Liquidity adjustment: {analysis.liquidityAdjustmentReasons.join("; ")}.</p>
            ) : null}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Sensitivity analysis</h2>
          <div className="mt-5 space-y-3">
            {analysis.sensitivity.map((scenario) => (
              <div key={scenario.label} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex justify-between gap-3">
                  <p className="font-bold text-slate-950">{scenario.label}</p>
                  <Badge tone={scenario.projectedNetProfit >= settings.minimumProfit ? "green" : "red"}>
                    {formatCurrency(scenario.projectedNetProfit)}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  ARV {formatCurrency(scenario.arv)} • Rehab {formatCurrency(scenario.rehabEstimate)} • ROI {formatPercent(scenario.roi)} • Annualized {formatPercent(scenario.annualizedROI)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="comps" className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Comparable sales</h2>
          <p className="mt-1 text-sm text-slate-500">
            Weighted ARV range: {formatCurrency(analysis.compArv.lowArv ?? analysis.arv * 0.95)} - {formatCurrency(analysis.compArv.highArv ?? analysis.arv * 1.05)}
          </p>
          <div className="mt-5 space-y-3">
            {deal.comparableSales.map((comp) => (
              <div key={comp.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex justify-between gap-4">
                  <p className="font-semibold text-slate-950">{comp.address}</p>
                  <p className="font-bold text-slate-950">{formatCurrency(comp.adjustedValue ?? comp.soldPrice + comp.adjustments)}</p>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Sold {formatCurrency(comp.soldPrice)} • {comp.distanceMiles.toFixed(2)} mi • adjusted by {formatCurrency(comp.adjustments)}
                </p>
              </div>
            ))}
          </div>
        </div>
        <CompForm dealId={deal.id} action={addComparableSale} />
      </section>

      <section id="risks" className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Risk flags</h2>
          <ul className="mt-5 space-y-3">
            {analysis.riskFlags.map((flag) => (
              <li key={flag.message} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-sm">
                <Badge tone={flag.severity === "high" ? "red" : "yellow"}>{flag.severity}</Badge>
                <span className="pt-1 text-slate-700">{flag.message}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">Market intelligence</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Median price / sqft</dt><dd className="font-bold">{formatCurrency(market?.medianPricePerSqft ?? 0)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Avg DOM</dt><dd className="font-bold">{market?.averageDaysOnMarket ?? "-"} days</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Price trend</dt><dd className="font-bold">{formatPercent(market?.priceTrendPercent ?? 0)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Rent estimate</dt><dd className="font-bold">{formatCurrency(market?.averageRent ?? 0)}</dd></div>
          </dl>
        </div>
      </section>

      <section id="notes" className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">Notes</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{deal.notes || "No notes yet."}</p>
      </section>
    </main>
  );
}
