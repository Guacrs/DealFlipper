import Link from "next/link";
import { Badge, scoreTone } from "@/components/Badge";
import { deriveActionLabel } from "@/lib/actionLayer";
import { rankLeadOpportunities } from "@/lib/leadScoring";
import { formatCurrency } from "@/lib/format";
import { getLeads, getSettings } from "@/lib/deals";
import { settingsToUnderwritingSettings } from "@/lib/mappers";

export default async function DealFinderPage() {
  const [leads, settings] = await Promise.all([getLeads(), getSettings()]);
  const rankedLeads = rankLeadOpportunities(leads, settingsToUnderwritingSettings(settings));

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
            Back to pipeline
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Deal Finder</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Mocked distressed and off-market leads ranked by margin potential, liquidity, and risk. The module is structured to swap in foreclosure,
            auction, MLS, tax lien, or enrichment APIs later.
          </p>
        </div>
        <Badge tone="slate">Placeholder auth: local investor workspace</Badge>
      </div>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">Filters</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">Price vs ARV gap</p>
            <p className="mt-1 text-xl font-bold text-slate-950">30%+ preferred</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">Days on market</p>
            <p className="mt-1 text-xl font-bold text-slate-950">45+ flagged</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">Distress indicators</p>
            <p className="mt-1 text-xl font-bold text-slate-950">Foreclosure, tax lien, auction</p>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4">
        {rankedLeads.map(({ lead, leadScore: scored, underwriting, rankScore }) => {
          return (
            <article key={lead.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  {(() => {
                    const actionLabel = deriveActionLabel(underwriting);
                    return (
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="slate">{lead.source.replace("_", " ")}</Badge>
                    <Badge tone={scoreTone(scored.opportunityScore)}>Opportunity {scored.opportunityScore}/100</Badge>
                    <Badge tone={scoreTone(underwriting.dealScore)}>Deal {underwriting.dealScore}/100</Badge>
                    <Badge tone={scoreTone(rankScore)}>Rank {rankScore}/100</Badge>
                    <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
                      {actionLabel}
                    </Badge>
                  </div>
                    );
                  })()}
                  <h2 className="mt-3 text-xl font-bold text-slate-950">{lead.property.address}</h2>
                  <p className="text-sm text-slate-500">
                    {lead.property.city}, {lead.property.stateProvince} {lead.property.postalCode}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm md:min-w-96">
                  <Metric label="List price" value={formatCurrency(lead.askingPrice ?? 0)} />
                  <Metric label="Est. ARV" value={formatCurrency(lead.estimatedArv ?? 0)} />
                  <Metric label="ARV gap" value={`${scored.arvGapPercent.toFixed(1)}%`} />
                  <Metric label="Final max offer" value={formatCurrency(underwriting.finalMaxOffer)} />
                </div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-500">Distress signals</p>
                  <p className="mt-2 text-sm text-slate-700">{lead.distressSignals || "None recorded"}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-500">Risk flags</p>
                  <p className="mt-2 text-sm text-slate-700">{lead.riskFlags || "No major flags"}</p>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-bold text-slate-950">{value}</p>
    </div>
  );
}
