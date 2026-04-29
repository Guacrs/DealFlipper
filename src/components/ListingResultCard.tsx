import { createDealFromLead } from "@/app/actions";
import { Badge, scoreTone } from "@/components/Badge";
import type { ArvEstimate } from "@/lib/arvProviders/types";
import { deriveActionLabel, isActionableDeal } from "@/lib/actionLayer";
import type { RankedLeadOpportunity } from "@/lib/leadScoring";
import { formatCurrency } from "@/lib/format";
import { listingResultKey } from "@/lib/normalizeListing";
import type { RawListing } from "@/lib/providers/types";

type Props = {
  listing: RawListing;
  opportunity: RankedLeadOpportunity;
  arvEstimate: ArvEstimate;
};

export function ListingResultCard({ listing, opportunity, arvEstimate }: Props) {
  const { score, underwriting } = opportunity;
  const actionLabel = deriveActionLabel(underwriting);
  const actionable = opportunity.isActionable ?? isActionableDeal(underwriting);
  const leadArv = opportunity.lead.estimatedArv;
  const arvDisplay = leadArv ? formatCurrency(leadArv) : "—";
  const rangeDisplay =
    arvEstimate.lowArv && arvEstimate.highArv
      ? `${formatCurrency(arvEstimate.lowArv)} – ${formatCurrency(arvEstimate.highArv)}`
      : "—";

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <Badge tone="slate">{listing.source.replace(/_/g, " ")}</Badge>
            <Badge tone={scoreTone(score.opportunityScore)}>Opportunity {score.opportunityScore}/100</Badge>
            <Badge tone={scoreTone(underwriting.dealScore)}>Deal {underwriting.dealScore}/100</Badge>
            <Badge tone={scoreTone(opportunity.rankingScore)}>Rank {opportunity.rankingScore}/100</Badge>
            <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
              {actionLabel}
            </Badge>
            {actionable ? <Badge tone="green">Worth acting on</Badge> : null}
            {opportunity.lead.arvMergeDecision ? (
              <span title="How final listing ARV was chosen (provider vs heuristic)">
                <Badge tone="slate">ARV: {opportunity.lead.arvMergeDecision.replace(/_/g, " ")}</Badge>
              </span>
            ) : null}
          </div>
          <h2 className="mt-3 truncate text-xl font-bold text-slate-950">{listing.address}</h2>
          <p className="text-sm text-slate-500">
            {listing.city}, {listing.region} {listing.postalCode ?? ""}
          </p>
          {listing.listingUrl ? (
            <p className="mt-2 truncate text-sm">
              <a href={listing.listingUrl} className="font-semibold text-emerald-700 hover:underline" target="_blank" rel="noreferrer">
                View listing
              </a>
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm md:min-w-80">
          <Metric label="List price" value={formatCurrency(listing.price ?? 0)} />
          <Metric label="Sqft" value={listing.squareFootage ? `${listing.squareFootage}` : "—"} />
          <Metric label="Est. ARV (lead)" value={arvDisplay} />
          <Metric label="ARV gap" value={`${score.arvGapPercent.toFixed(1)}%`} />
          <Metric label="ARV source" value={arvEstimate.source.replace(/_/g, " ")} />
          <Metric label="ARV confidence" value={`${arvEstimate.confidence}/100`} />
          <Metric label="ARV range" value={rangeDisplay} />
          <Metric label="ARV (underwriting)" value={underwriting.arv ? formatCurrency(underwriting.arv) : "—"} />
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-500">Distress signals</p>
          <p className="mt-2 text-sm text-slate-700">
            {Array.isArray(opportunity.lead.distressSignals)
              ? opportunity.lead.distressSignals.join(", ") || "None detected"
              : typeof opportunity.lead.distressSignals === "string"
                ? opportunity.lead.distressSignals || "None detected"
                : "None detected"}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-500">Max offer (final)</p>
          <p className="mt-2 text-lg font-bold text-slate-950">{formatCurrency(underwriting.finalMaxOffer)}</p>
          <p className="mt-1 text-xs text-slate-500">Conservative underwriting preview (no comps until you save the deal).</p>
        </div>
      </div>
      {arvEstimate.notes?.length ? (
        <p className="mt-3 text-xs text-slate-500">{arvEstimate.notes.join(" ")}</p>
      ) : null}
      <form action={createDealFromLead} className="mt-4 flex flex-wrap gap-2">
        <input type="hidden" name="rawListingJson" value={JSON.stringify(listing)} />
        <input type="hidden" name="arvEstimateJson" value={JSON.stringify(arvEstimate)} />
        <input type="hidden" name="postalCode" value={listing.postalCode ?? ""} />
        <button
          type="submit"
          className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
        >
          Analyze as Deal
        </button>
      </form>
    </article>
  );
}

export function listingCardKey(listing: RawListing) {
  return listingResultKey(listing);
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-bold text-slate-950">{value}</p>
    </div>
  );
}
