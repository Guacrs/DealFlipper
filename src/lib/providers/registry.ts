import type { ListingProvider } from "./types";
import { getApifyListingProvider } from "./apifyListingProvider";
import { countyAuctionListingProvider } from "./countyAuctionListingProvider";
import { homepathListingProvider } from "./homepathListingProvider";
import { homestepsListingProvider } from "./homestepsListingProvider";
import { hudListingProvider } from "./hudListingProvider";
import { mockListingProvider } from "./mockListingProvider";
import { getOctoparseCsvListingProvider } from "./octoparseCsvProvider";
import { getRentCastListingProvider } from "./rentcastListingProvider";

const KNOWN_PROVIDERS = new Set([
  "mock",
  "mock_zillow",
  "rentcast",
  "apify",
  "octoparse_csv",
  "hud",
  "homepath",
  "homesteps",
  "county_auction",
]);

/**
 * Parses LISTING_PROVIDERS (comma-separated) or falls back to LISTING_PROVIDER single value (backward compatible).
 */
export function parseConfiguredListingProviders(): string[] {
  const multi = process.env.LISTING_PROVIDERS?.trim();
  if (multi) {
    return multi
      .split(",")
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean)
      .filter((name, index, arr) => arr.indexOf(name) === index);
  }
  const single = (process.env.LISTING_PROVIDER ?? "mock").trim().toLowerCase();
  return single ? [single] : ["mock"];
}

export function resolveListingProviderByName(rawName: string): ListingProvider[] {
  const name = rawName.trim().toLowerCase();

  if (name === "mock") return [mockListingProvider];

  if (name === "mock_zillow") {
    /** mock provider with CSV-style source filtering */
    const base = mockListingProvider;
    const filtered: ListingProvider = {
      name: "mock_zillow",
      async searchListings(input) {
        const withFilter = {
          ...input,
          sourceFilter: "mock_zillow",
          limit: input.limit ?? 25,
        };
        return base.searchListings(withFilter);
      },
    };
    return [filtered];
  }

  if (name === "rentcast") return [getRentCastListingProvider()];
  if (name === "apify") return [getApifyListingProvider()];
  if (name === "octoparse_csv") return [getOctoparseCsvListingProvider()];
  if (name === "hud") return [hudListingProvider];
  if (name === "homepath") return [homepathListingProvider];
  if (name === "homesteps") return [homestepsListingProvider];
  if (name === "county_auction") return [countyAuctionListingProvider];

  throw new Error(
    `Unknown listing provider "${rawName}". Known: ${[...KNOWN_PROVIDERS].sort().join(", ")}.`,
  );
}

/** Single provider by slug (backward compatible env LISTING_PROVIDER). */
export function getListingProvider(name = process.env.LISTING_PROVIDER ?? "mock"): ListingProvider {
  const providers = resolveListingProviderByName(name);
  if (providers.length !== 1) {
    throw new Error(`Unexpected: provider "${name}" resolved to multiple instances`);
  }
  return providers[0];
}

/** Ordered list when LISTING_PROVIDERS is multi-source. Preserves duplicates if user duplicates names. */
export function getConfiguredListingProviders(): ListingProvider[] {
  const ids = parseConfiguredListingProviders();
  return resolveListingProvidersByIds(ids);
}

/** Explicit provider id list from env override or Deal Finder UI. */
export function resolveListingProvidersByIds(ids: string[]): ListingProvider[] {
  const out: ListingProvider[] = [];
  for (const raw of ids) {
    try {
      out.push(...resolveListingProviderByName(raw));
    } catch {
      console.warn(`[registry] Skipping unknown listing provider: ${raw}`);
    }
  }
  return out.length > 0 ? out : [mockListingProvider];
}

export function slugifyConfiguredProvidersDisplay(): string {
  return parseConfiguredListingProviders().join("+");
}
