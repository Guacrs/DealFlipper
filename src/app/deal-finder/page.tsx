import Link from "next/link";
import { Suspense } from "react";
import { Badge, scoreTone } from "@/components/Badge";
import { DealFinderSearchForm } from "@/components/DealFinderSearchForm";
import { deriveActionLabel } from "@/lib/actionLayer";
import { listingCardKey, ListingResultCard } from "@/components/ListingResultCard";
import { rankLeadOpportunities } from "@/lib/leadScoring";
import { searchAndRankListings } from "@/lib/listingSearch";
import { getLeads, getSettings } from "@/lib/deals";
import { formatCurrency } from "@/lib/format";
import { settingsToUnderwritingSettings } from "@/lib/mappers";
import type { ListingCountry } from "@/lib/providers/types";
import type { FinderMode } from "@/lib/listingSearch";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function param(searchParams: Record<string, string | string[] | undefined>, key: string) {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

function listingProviderFromParam(value: string | undefined): "mock" | "mock_zillow" | "rentcast" | "apify" | "octoparse_csv" {
  if (value === "rentcast" || value === "apify" || value === "mock_zillow" || value === "octoparse_csv") return value;
  return "mock";
}

function arvProviderFromParam(value: string | undefined): "mock" | "rentcast" {
  if (value === "rentcast") return value;
  return "mock";
}

export default async function DealFinderPage({ searchParams }: PageProps) {
  const resolved = (await searchParams) ?? {};
  const city = param(resolved, "city")?.trim() ?? "";
  const region = param(resolved, "region")?.trim() ?? "";
  const countryRaw = param(resolved, "country")?.trim().toUpperCase() ?? "US";
  const country: ListingCountry = countryRaw === "CA" ? "CA" : "US";
  const maxPriceRaw = param(resolved, "maxPrice");
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;
  const propertyType = param(resolved, "propertyType")?.trim() ?? "all";
  const limitRaw = param(resolved, "limit");
  const limit = limitRaw ? Math.min(Math.max(Number(limitRaw), 1), 50) : 25;
  const modeRaw = param(resolved, "mode")?.trim().toLowerCase();
  const mode: FinderMode = modeRaw === "relaxed" ? "relaxed" : "strict";
  const listingProvider = listingProviderFromParam(param(resolved, "listingProvider")?.trim().toLowerCase());
  const arvProvider = arvProviderFromParam(param(resolved, "arvProvider")?.trim().toLowerCase());
  const sourceFilter = listingProvider === "mock_zillow" ? "mock_zillow" : undefined;

  const [settingsRecord, dbLeads] = await Promise.all([getSettings(), getLeads()]);
  const settings = settingsToUnderwritingSettings(settingsRecord);
  const rankedDbLeads = rankLeadOpportunities(dbLeads, settings);

  const hasOnlineSearch = Boolean(city && region);
  const listingSearch = hasOnlineSearch
    ? await searchAndRankListings(
        {
          city,
          region,
          country,
          maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
          limit,
          propertyType: propertyType === "all" ? undefined : propertyType,
          mode,
          sourceFilter,
        },
        settings,
        mode,
        listingProvider === "mock_zillow" ? "mock" : listingProvider,
        arvProvider,
      )
    : null;
  const rankedListings = listingSearch?.accepted ?? [];
  const rejectedListings = listingSearch?.rejected ?? [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
            Back to pipeline
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Deal Finder</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Search by city and region, pull listings from the active provider (mock for now), normalize into leads, score and rank them, then open the best
            opportunities as full deals for comps and underwriting.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="slate">Listings: {listingSearch?.listingProvider ?? listingProvider}</Badge>
          <Badge tone="slate">ARV: {listingSearch?.arvProvider ?? arvProvider}</Badge>
        </div>
      </div>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">Search listings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Mock data includes sample rows for Cleveland OH, Flint MI, Milwaukee WI, Toronto ON, and Hamilton ON. Try{" "}
          <strong>Cleveland</strong> + <strong>OH</strong> (US) or <strong>Hamilton</strong> + <strong>ON</strong> (CA).
        </p>
        <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Loading search…</p>}>
          <DealFinderSearchForm
            defaults={{
              city: city || "Cleveland",
              region: region || "OH",
              country,
              maxPrice: maxPrice !== undefined && Number.isFinite(maxPrice) ? String(maxPrice) : "",
              propertyType: propertyType || "all",
              limit: String(limit),
              mode,
              listingProvider,
              arvProvider,
            }}
          />
        </Suspense>
      </section>

      {hasOnlineSearch ? (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-slate-950">
            Results for {city}, {region} ({rankedListings.length} listing{rankedListings.length === 1 ? "" : "s"})
          </h2>
          {rankedListings.length ? (
            <div className="mt-4 grid gap-4">
              {rankedListings.map(({ listing, opportunity, arvEstimate }) => (
                <ListingResultCard
                  key={listingCardKey(listing)}
                  listing={listing}
                  opportunity={opportunity}
                  arvEstimate={arvEstimate}
                />
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
              No listings passed the {mode} deal gates. {mode === "strict"
                ? "Strict mode requires opportunity > 60, projected profit > $20,000, ARV gap > 15%, and complete core fields."
                : "Relaxed mode still filters obvious low-quality rows but keeps borderline leads for manual review."} Try another city or raise max price.
            </p>
          )}
        </section>
      ) : null}

      {hasOnlineSearch ? (
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">
            Rejected listings debug ({rejectedListings.length})
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Shows listings excluded before ranking and why they were filtered out.
          </p>
          {rejectedListings.length ? (
            <ul className="mt-4 space-y-3">
              {rejectedListings.slice(0, 30).map(({ listing, rejectionReasons, arvGapRatio, opportunity }) => (
                <li key={`${listing.source}:${listing.sourceId}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">
                      {listing.address} ({listing.city}, {listing.region})
                    </p>
                    <span className="text-xs text-slate-500">{formatCurrency(listing.price ?? 0)}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    opp {opportunity.score.opportunityScore} • profit {formatCurrency(opportunity.underwriting.projectedNetProfit)} • ARV gap {(arvGapRatio * 100).toFixed(1)}% • sqft {listing.squareFootage && listing.squareFootage > 0 ? "yes" : "missing"} • price {listing.price && listing.price > 0 ? "yes" : "missing"}
                  </p>
                  <ul className="mt-2 list-disc pl-5 text-xs text-rose-700">
                    {rejectionReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600">No rejected listings for this query.</p>
          )}
        </section>
      ) : null}

      <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">Saved leads (database)</h2>
        <p className="mt-1 text-sm text-slate-500">Seeded leads from your local workspace; unchanged by online search.</p>
      </section>

      <section className="mt-6 grid gap-4">
        {rankedDbLeads.map(({ lead, leadScore: scored, underwriting, rankScore }) => {
          const actionLabel = deriveActionLabel(underwriting);
          return (
            <article key={lead.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="slate">{lead.source.replace("_", " ")}</Badge>
                    <Badge tone={scoreTone(scored.opportunityScore)}>Opportunity {scored.opportunityScore}/100</Badge>
                    <Badge tone={scoreTone(underwriting.dealScore)}>Deal {underwriting.dealScore}/100</Badge>
                    <Badge tone={scoreTone(rankScore)}>Rank {rankScore}/100</Badge>
                    <Badge tone={actionLabel === "Call" ? "green" : actionLabel === "Offer" ? "blue" : actionLabel === "Review" ? "yellow" : "red"}>
                      {actionLabel}
                    </Badge>
                  </div>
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
