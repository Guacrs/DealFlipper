import Link from "next/link";
import { Badge, recommendationTone, scoreTone } from "@/components/Badge";
import { DeleteDealButton } from "@/components/DeleteDealButton";
import { analyzeDeal } from "@/lib/analysis";
import { getDeals, getLeads, getSettings } from "@/lib/deals";
import { formatCurrency, formatPercent } from "@/lib/format";
import { scoreLead } from "@/lib/leadScoring";
import { compsToAnalysisInput, dealToAnalysisInput, marketToAnalysisInput, settingsToAnalysisSettings } from "@/lib/mappers";

const pipelineColumns = ["New", "Analyzing", "Offer", "Closed"] as const;

export default async function DashboardPage() {
  const [deals, settings, leads] = await Promise.all([getDeals(), getSettings(), getLeads()]);
  const analysisSettings = settingsToAnalysisSettings(settings);
  const rankedLeads = leads.map((lead) => ({ lead, score: scoreLead(lead) })).sort((a, b) => b.score.opportunityScore - a.score.opportunityScore);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl bg-slate-950 px-6 py-8 text-white shadow-xl sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">FlipScope Pro</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Deal underwriting and lead discovery</h1>
            <p className="mt-4 max-w-3xl text-slate-300">
              Normalize property data, underwrite with comps and market intelligence, rank distressed leads, and generate investor-ready summaries.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/deals/new" className="rounded-full bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm hover:bg-emerald-300">
              New Deal
            </Link>
            <Link href="/deal-finder" className="rounded-full border border-white/20 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">
              Deal Finder
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Active deals</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{deals.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Ranked leads</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{leads.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Target ROI</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{formatPercent(settings.targetRoiPercent)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Minimum profit</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{formatCurrency(settings.minimumProfit)}</p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Pipeline</h2>
            <p className="text-sm text-slate-500">New &gt; Analyzing &gt; Offer &gt; Closed</p>
          </div>
          <Link href="/settings" className="text-sm font-bold text-emerald-700 hover:text-emerald-800">
            Underwriting settings
          </Link>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-4">
          {pipelineColumns.map((column) => (
            <div key={column} className="rounded-2xl bg-slate-50 p-3">
              <h3 className="px-2 py-1 text-sm font-bold uppercase tracking-wide text-slate-500">{column}</h3>
              <div className="mt-3 space-y-3">
                {deals.filter((deal) => deal.pipelineStage.toLowerCase() === column.toLowerCase()).map((deal) => {
                  const analysis = analyzeDeal(dealToAnalysisInput(deal), analysisSettings, compsToAnalysisInput(deal), marketToAnalysisInput(deal));

                  return (
                    <article key={deal.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-slate-950">{deal.property.address}</h4>
                          <p className="text-sm text-slate-500">{deal.property.city}, {deal.property.stateProvince}</p>
                        </div>
                        <Badge tone={scoreTone(analysis.dealScore)}>{analysis.dealScore}</Badge>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-slate-500">Profit</p>
                          <p className="font-bold">{formatCurrency(analysis.projectedNetProfit)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Safe max offer</p>
                          <p className="font-bold">{formatCurrency(analysis.confidenceAdjustedMaxOffer)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Annualized ROI</p>
                          <p className="font-bold">{formatPercent(analysis.annualizedROI)}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Confidence</p>
                          <p className="font-bold">{analysis.confidenceScore}/100</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
                        {analysis.hardStopReasons.length > 0 ? <Badge tone="red">{analysis.hardStopReasons.length} hard stop</Badge> : null}
                        <Link className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50" href={`/deals/${deal.id}`}>
                          View
                        </Link>
                        <Link className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50" href={`/deals/${deal.id}/edit`}>
                          Edit
                        </Link>
                        <DeleteDealButton dealId={deal.id} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Top distressed leads</h2>
            <p className="text-sm text-slate-500">Mocked lead discovery layer, ready for API-backed sources.</p>
          </div>
          <Link href="/deal-finder" className="text-sm font-bold text-emerald-700">Open Deal Finder</Link>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {rankedLeads.slice(0, 3).map(({ lead, score }) => (
            <article key={lead.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-950">{lead.property.address}</h3>
                  <p className="text-sm text-slate-500">{lead.source.replace("_", " ")} | {lead.daysOnMarket} DOM</p>
                </div>
                <Badge tone={scoreTone(score.opportunityScore)}>{score.opportunityScore}</Badge>
              </div>
              <p className="mt-3 text-sm text-slate-600">{lead.distressSignals}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <span>Ask: <strong>{formatCurrency(lead.askingPrice ?? 0)}</strong></span>
                <span>ARV: <strong>{formatCurrency(lead.estimatedArv ?? 0)}</strong></span>
                <span>Equity: <strong>{formatCurrency(lead.estimatedEquity ?? 0)}</strong></span>
                <span>Risk: <strong>{score.riskLevel}</strong></span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
