import type { ListingProvider, ListingSearchInput, RawListing } from "./types";
import { listingInBoundingBox, listingWithinRadius } from "./geoSearch";

export type ProviderSearchStats = {
  searchedProviders: string[];
  countsByProvider: Record<string, number>;
};

function normalizeDedupKey(parts: string[]): string {
  return parts
    .map((part) =>
      part
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " "),
    )
    .join("|");
}

/** Address + normalized price + sourceId for dedupe of same listing across sources. */
export function dedupeListingKey(listing: RawListing): string {
  const price = listing.price != null ? String(Math.round(listing.price)) : "noprice";
  return normalizeDedupKey([listing.address, listing.sourceId, price]);
}

/**
 * Apply optional bounding box / radius filter (providers may return rows without coords; those stay when geo constraints exist only if coords missing — inclusive).
 */
export function filterByGeoHints(input: ListingSearchInput, listings: RawListing[]): RawListing[] {
  return listings.filter(
    (l) => listingInBoundingBox(l, input.boundingBox) && listingWithinRadius(l, input.centerLat, input.centerLng, input.radiusMiles),
  );
}

/**
 * Call each provider with the same search input; merge, geo-filter (client-side safety net), dedupe by address+price+sourceId.
 * Order preserved: first occurrence wins (first provider wins for duplicate chains).
 */
export async function searchAcrossProvidersWithStats(
  input: ListingSearchInput,
  providers: ListingProvider[],
): Promise<{ listings: RawListing[]; stats: ProviderSearchStats }> {
  const perProviderLimit = providers.length === 0
    ? 0
    : Math.min(Math.max(Math.ceil((input.limit ?? 25) / providers.length) * 3, Math.max(input.limit ?? 25, 10)), 200);

  const inputWithBudget = {
    ...input,
    limit: perProviderLimit,
  };

  const settled = await Promise.allSettled(
    providers.map(async (provider) => {
      try {
        const rows = await provider.searchListings(inputWithBudget);
        return { provider: provider.name, rows };
      } catch (error) {
        console.warn(`[multiProviderSearch] Provider "${provider.name}" failed`, error);
        return { provider: provider.name, rows: [] as RawListing[] };
      }
    }),
  );

  const countsByProvider: Record<string, number> = {};
  const searchedProviders: string[] = [];

  const merged: RawListing[] = [];
  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    const { provider, rows } = result.value;
    searchedProviders.push(provider);
    countsByProvider[provider] = rows.length;
    merged.push(...rows);
  }

  const geoFiltered = filterByGeoHints(input, merged);

  const seen = new Set<string>();
  const unique: RawListing[] = [];
  for (const row of geoFiltered) {
    const key = dedupeListingKey(row);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(row);
  }

  const finalLimit = Math.min(Math.max(input.limit ?? 25, 1), 500);
  return {
    listings: unique.slice(0, finalLimit),
    stats: { searchedProviders, countsByProvider },
  };
}

/** Back-compat shorthand for callers that only need merged rows. */
export async function searchAcrossProviders(
  input: ListingSearchInput,
  providers: ListingProvider[],
): Promise<RawListing[]> {
  const { listings } = await searchAcrossProvidersWithStats(input, providers);
  return listings;
}
