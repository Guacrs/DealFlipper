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
import { parseConfiguredListingProviders } from "@/lib/providers/registry";
import { parseListingProviderQueryParam, slugListToQueryParam, resolveListingProvidersForDealFinder } from "@/lib/providers/providerSelection";
import type { ListingCountry, ListingSearchInput } from "@/lib/providers/types";
import type { FinderMode } from "@/lib/listingSearch";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function param(searchParams: Record<string, string | string[] | undefined>, key: string) {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

function optionalNumber(value: string | undefined): number | undefined {
  if (value == null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function arvProviderFromParam(value: string | undefined): "mock" | "rentcast" | undefined {
  if (value !== "rentcast" && value !== "mock") return undefined;
  return value;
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

  const boundsNorth = optionalNumber(param(resolved, "boundsNorth"));
  const boundsSouth = optionalNumber(param(resolved, "boundsSouth"));
  const boundsEast = optionalNumber(param(resolved, "boundsEast"));
  const boundsWest = optionalNumber(param(resolved, "boundsWest"));
  const centerLat = optionalNumber(param(resolved, "centerLat"));
  const centerLng = optionalNumber(param(resolved, "centerLng"));
  const radiusMiles = optionalNumber(param(resolved, "radiusMiles"));

  const bbox =
    boundsNorth != null &&
    boundsSouth != null &&
    boundsEast != null &&
    boundsWest != null &&
    Number.isFinite(boundsNorth) &&
    Number.isFinite(boundsSouth) &&
    Number.isFinite(boundsEast) &&
    Number.isFinite(boundsWest)
      ? { north: boundsNorth, south: boundsSouth, east: boundsEast, west: boundsWest }
      : undefined;

  const listingProvidersParamRaw = param(resolved, "listingProviders")?.trim() ?? "";
  const listingOverride = parseListingProviderQueryParam(listingProvidersParamRaw);
  const resolver = resolveListingProvidersForDealFinder(listingOverride);
  const resolvedArvSlug = arvProviderFromParam(param(resolved, "arvProvider"));

  const listingSearchDefaultsString =
    resolver.chainIds.length > 1
      ? slugListToQueryParam(resolver.chainIds)
      : slugListToQueryParam([resolver.chainIds[0] ?? "mock"]);

  const [settingsRecord, dbLeads] = await Promise.all([getSettings(), getLeads()]);
  const settings = settingsToUnderwritingSettings(settingsRecord);
  const rankedDbLeads = rankLeadOpportunities(dbLeads, settings);

  const envDefaultChainDisplay = slugListToQueryParam(parseConfiguredListingProviders());

  const hasOnlineSearch = Boolean(city && region);

  const listingSearchInputBase: ListingSearchInput = {
    city,
    region,
    country,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    limit,
    propertyType: propertyType === "all" ? undefined : propertyType,
    mode,
    ...(bbox ? { boundingBox: bbox } : {}),
    ...(centerLat != null ? { centerLat } : {}),
    ...(centerLng != null ? { centerLng } : {}),
    ...(radiusMiles != null ? { radiusMiles } : {}),
  };

  const listingSearch = hasOnlineSearch
    ? await searchAndRankListings(
        listingSearchInputBase,
        settings,
        mode,
        { providers: resolver.providers, chainIds: resolver.chainIds },
        resolvedArvSlug,
      )
    : null;

  const rankedListings = listingSearch?.accepted ?? [];
  const rejectedListings = listingSearch?.rejected ?? [];
  const providerStats = listingSearch?.listingProviderSummaries;

  const activeArvSlug = resolvedArvSlug ?? ((process.env.ARV_PROVIDER ?? "mock").trim() || "mock");

  const emptyProviderNote =
    providerStats?.emptyProviders.length && providerStats.emptyProviders.length > 0
      ? `These sources returned zero raw rows before merge: ${providerStats.emptyProviders.join(", ")}.`
      : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
            Back to pipeline
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Deal Finder</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Search by city and region (optional map bbox / radius for CSV inventory). Combine multiple realistic listing sources —
            normalized into leads, RentCast-compatible ARV hooks, underwriting, ranking — without betting the product on a single retail scrape.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1">
          <div className="flex flex-wrap gap-2">
            <Badge tone="slate">
              Listings chain:{" "}
              {hasOnlineSearch
                ? resolver.isMultiProvider
                  ? resolver.chainIds.join(" + ")
                  : resolver.chainIds[0]
                : envDefaultChainDisplay}
            </Badge>
            <Badge tone="slate">Env default: {envDefaultChainDisplay}</Badge>
            <Badge tone="slate">ARV: {activeArvSlug}</Badge>
          </div>
          {resolver.isMultiProvider ? (
            <p className="max-w-md text-xs text-slate-500">
              Merge & dedupe: same address + list price + source id across providers.
            </p>
          ) : null}
        </div>
      </div>

      {hasOnlineSearch && providerStats ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-sm font-bold text-slate-900">Provider run</h2>
          <p className="mt-1 text-xs text-slate-600">
            Searched: <span className="font-semibold text-slate-800">{providerStats.searchedProviders.join(", ")}</span>
            {" · "}
            Merged candidates (pre-gates):{" "}
            <span className="font-semibold text-slate-800">{providerStats.mergedCount}</span>
          </p>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs">
            {providerStats.searchedProviders.map((name) => (
              <li key={name}>
                <span
                  className={`rounded-full px-2 py-0.5 font-medium ${
                    (providerStats.countsByProvider[name] ?? 0) === 0 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {name}: {providerStats.countsByProvider[name] ?? 0}
                </span>
              </li>
            ))}
          </ul>
          {emptyProviderNote ? <p className="mt-2 text-xs text-amber-700">{emptyProviderNote}</p> : null}
        </section>
      ) : null}

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-950">Search listings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Mock inventory includes OH / MI / WI / ON sample rows (use Listings dropdown for{" "}
          <strong>mock_zillow</strong>). Set <code className="rounded bg-slate-100 px-1">LISTING_PROVIDERS=rentcast,octoparse_csv</code> in{" "}
          <code className="rounded bg-slate-100 px-1">.env</code> for server-side multi-source defaults.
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
              listingProviders:
                listingProvidersParamRaw ||
                (!hasOnlineSearch ? "" : resolver.isMultiProvider ? listingSearchDefaultsString : resolver.chainIds[0]),
              arvProvider: resolvedArvSlug ?? "",
              boundsNorth: boundsNorth != null ? String(boundsNorth) : "",
              boundsSouth: boundsSouth != null ? String(boundsSouth) : "",
              boundsEast: boundsEast != null ? String(boundsEast) : "",
              boundsWest: boundsWest != null ? String(boundsWest) : "",
              centerLat: centerLat != null ? String(centerLat) : "",
              centerLng: centerLng != null ? String(centerLng) : "",
              radiusMiles: radiusMiles != null ? String(radiusMiles) : "",
            }}
          />
        </Suspense>
      </section>

      {hasOnlineSearch ? (
        <section className="mt-6">
          <h2 className="text-lg font-bold text-slate-950">
            Results for {city}, {region} ({rankedListings.length} listing{rankedListings.length === 1 ? "" : "s"}
            {" passed gates"}
            )
          </h2>
          {providerStats?.mergedCount === 0 ? (
            <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No merged listings returned from any provider before scoring. Confirm API keys (<strong>RentCast</strong>,{" "}
              <strong>Apify</strong>), <strong>OCTOPARSE_CSV_PATH</strong>, and that your CSV/export matches city/region —
              or add optional bounds if your CSV uses coordinates without city/state columns.
              {emptyProviderNote ? <> {emptyProviderNote}</> : null}
            </p>
          ) : null}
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
          ) : providerStats?.mergedCount !== 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
              No listings passed the {mode} deal gates. {mode === "strict"
                ? "Strict mode requires opportunity > 60, projected profit > $20,000, ARV gap > 15%, and complete core fields."
                : "Relaxed mode still filters obvious low-quality rows but keeps borderline leads for manual review."}{" "}
              Try relaxed mode or raise max price.
            </p>
          ) : null}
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
                    opp {opportunity.score.opportunityScore} • profit {formatCurrency(opportunity.underwriting.projectedNetProfit)} • ARV gap{" "}
                    {(arvGapRatio * 100).toFixed(1)}% • sqft {listing.squareFootage && listing.squareFootage > 0 ? "yes" : "missing"} • price{" "}
                    {listing.price && listing.price > 0 ? "yes" : "missing"}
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
