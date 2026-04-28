import Link from "next/link";
import { Badge, recommendationTone, scoreTone } from "@/components/Badge";
import { deriveActionLabel } from "@/lib/actionLayer";
import { analyzeDeal } from "@/lib/analysis";
import { rankDeals } from "@/lib/dealRanking";
import { getDeals, getLeads, getSettings } from "@/lib/deals";
import { formatCurrency } from "@/lib/format";
import { rankLeadOpportunities } from "@/lib/leadScoring";
import { settingsToUnderwritingSettings } from "@/lib/mappers";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function paramValue(searchParams: Record<string, string | string[] | undefined>, key: string) {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

function QuickAnalyzeResult({
  price,
  sqft,
  arv,
}: {
  price: number;
  sqft: number;
  arv: number;
}) {
  const settings = settingsToUnderwritingSettings(null);
  const deal = {
    propertyAddress: "Quick analysis",
    city: "",
    region: "",
    country: "USA",
    askingPrice: price,
    squareFootage: sqft,
    beds: null,
    baths: null,
    yearBuilt: null,
    estimatedArv: arv,
    rehabLevel: "medium" as const,
    manualRehabEstimate: null,
    holdingPeriodMonths: settings.defaultHoldingMonths,
    financingType: "hard_money" as const,
    interestRate: settings.hardMoneyInterestRate,
    loanPoints: settings.hardMoneyPoints,
    downPaymentPercent: settings.defaultDownPaymentPercent,
    closingCostPercent: settings.defaultClosingCostPercent,
    sellingCostPercent: settings.defaultSellingCostPercent,
    contingencyPercent: settings.defaultContingencyPercent,
  };
  const analysis = analyzeDeal(deal, settings);
  const actionLabel = deriveActionLabel(analysis);

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
        <Badge tone={scoreTone(analysis.dealScore)}>Score {analysis.dealScore}</Badge>
        <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
          Action: {actionLabel}
        </Badge>
      </div>
      <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
        <p>Max offer: <strong>{formatCurrency(analysis.finalMaxOffer)}</strong></p>
        <p>Profit: <strong>{formatCurrency(analysis.projectedNetProfit)}</strong></p>
      </div>
    </div>
  );
}

export default async function WorkflowDashboard({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const [deals, leads, settingsRecord] = await Promise.all([getDeals(), getLeads(), getSettings()]);
  const settings = settingsToUnderwritingSettings(settingsRecord);
  const rankedDeals = rankDeals(deals, settings);
  const rankedLeads = rankLeadOpportunities(leads, settings);
  const callDeals = rankedDeals.filter(({ actionLabel }) => actionLabel === "Call");
  const actionReviewDeals = rankedDeals.filter(({ actionLabel }) => actionLabel === "Review");
  const reviewDeals = rankedDeals.filter(({ analysis }) => analysis.recommendation === "Review" || analysis.warningReasons.length > 0);
  const passedDeals = rankedDeals.filter(({ analysis, deal }) => analysis.recommendation === "Pass" || deal.pipelineStage.toLowerCase() === "passed");
  const price = Number(paramValue(resolvedSearchParams, "price") ?? 0);
  const sqft = Number(paramValue(resolvedSearchParams, "sqft") ?? 0);
  const arv = Number(paramValue(resolvedSearchParams, "arv") ?? 0);
  const hasQuickAnalyze = price > 0 && sqft > 0 && arv > 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-emerald-600">Daily workflow</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">Investor dashboard</h1>
          <p className="mt-2 text-slate-600">Start with ranked opportunities, review risky deals, and quick-check new leads.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700">Pipeline</Link>
          <Link href="/deals/new" className="rounded-full bg-slate-950 px-4 py-2 text-sm font-bold text-white">New Deal</Link>
        </div>
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-950">Top 3 deals</h2>
          <div className="mt-4 grid gap-4">
            {rankedDeals.slice(0, 3).map(({ deal, analysis, finalRankScore, actionLabel }) => (
              <Link key={deal.id} href={`/deals/${deal.id}`} className="rounded-2xl border border-slate-200 p-4 hover:bg-slate-50">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-950">{deal.property.address}</h3>
                    <p className="text-sm text-slate-500">{deal.pipelineStage}</p>
                  </div>
                  <Badge tone={scoreTone(finalRankScore)}>Rank {finalRankScore}</Badge>
                </div>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
                  <span>Profit <strong>{formatCurrency(analysis.projectedNetProfit)}</strong></span>
                  <span>Max offer <strong>{formatCurrency(analysis.finalMaxOffer)}</strong></span>
                  <span>Score <strong>{analysis.dealScore}</strong></span>
                  <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
                    {actionLabel}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-950">Quick analyze</h2>
          <form className="mt-4 grid gap-3">
            <input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" name="price" type="number" placeholder="Price" defaultValue={price || ""} />
            <input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" name="sqft" type="number" placeholder="Square footage" defaultValue={sqft || ""} />
            <input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" name="arv" type="number" placeholder="ARV" defaultValue={arv || ""} />
            <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white">Analyze</button>
          </form>
          {hasQuickAnalyze ? <QuickAnalyzeResult price={price} sqft={sqft} arv={arv} /> : null}
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-3">
        <ListCard title="Deals to CALL" items={callDeals.slice(0, 5).map(({ deal, analysis }) => `${deal.property.address} - ${formatCurrency(analysis.projectedNetProfit)} projected`)} />
        <ListCard title="Deals to REVIEW" items={actionReviewDeals.slice(0, 5).map(({ deal, analysis }) => `${deal.property.address} - ${analysis.warningReasons.length} warning(s)`)} />
        <ListCard title="Passed deals (collapsed)" items={passedDeals.slice(0, 5).map(({ deal, analysis }) => `${deal.property.address} - ${analysis.hardStopReasons[0] ?? "Pass"}`)} />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <ListCard title="Needs review" items={reviewDeals.slice(0, 5).map(({ deal, analysis }) => `${deal.property.address} - ${analysis.warningReasons.length} warning(s)`)} />
        <ListCard title="Recent leads" items={rankedLeads.slice(0, 5).map(({ lead, rankingScore }) => `${lead.property?.address ?? "Lead"} - Rank ${rankingScore}`)} />
      </section>

      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-xl font-bold text-slate-950">All deals</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-4">Address</th>
                <th className="px-4 py-4">Profit</th>
                <th className="px-4 py-4">Max offer</th>
                <th className="px-4 py-4">Score</th>
                <th className="px-4 py-4">Action</th>
                <th className="px-4 py-4">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankedDeals
                .filter(({ analysis }) => analysis.confidenceScore >= 45 && analysis.fragilityScore <= 90)
                .map(({ deal, analysis }) => (
                <tr key={deal.id}>
                  <td className="px-6 py-4 font-semibold"><Link href={`/deals/${deal.id}`}>{deal.property.address}</Link></td>
                  <td className="px-4 py-4">{formatCurrency(analysis.projectedNetProfit)}</td>
                  <td className="px-4 py-4">{formatCurrency(analysis.finalMaxOffer)}</td>
                  <td className="px-4 py-4">{analysis.dealScore}/100</td>
                  <td className="px-4 py-4">
                    <Badge tone={deriveActionLabel(analysis) === "Call" ? "green" : deriveActionLabel(analysis) === "Offer" ? "blue" : deriveActionLabel(analysis) === "Review" ? "yellow" : "red"}>
                      {deriveActionLabel(analysis)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4"><Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function ListCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-950">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm text-slate-600">
        {items.length ? items.map((item) => <li key={item}>{item}</li>) : <li>None</li>}
      </ul>
    </div>
  );
}
