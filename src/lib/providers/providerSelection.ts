import { parseConfiguredListingProviders, resolveListingProvidersByIds } from "./registry";
import type { ListingProvider } from "./types";

const VALID_SLUGS = [
  "mock",
  "mock_zillow",
  "rentcast",
  "apify",
  "octoparse_csv",
  "hud",
  "homepath",
  "homesteps",
  "county_auction",
  "composite",
] as const;

export type DealFinderListingSlug = (typeof VALID_SLUGS)[number];

/** Parses Deal Finder GET param listingProviders=rencast+hud */
export function parseListingProviderQueryParam(query: string | undefined): string[] | null {
  const raw = query?.trim().toLowerCase();
  if (!raw) return null;

  const parts = raw.includes("+")
    ? raw.split("+").map((s) => s.trim()).filter(Boolean)
    : raw.split(",").map((s) => s.trim()).filter(Boolean);

  const validSet = new Set<string>(VALID_SLUGS as unknown as string[]);
  const filtered = [...new Set(parts.filter((slug) => validSet.has(slug)))];
  return filtered.length > 0 ? filtered : null;
}

function chainFromOverrideSlugs(slugs: string[]): string[] {
  if (slugs.length === 1 && slugs[0] === "composite") {
    return parseConfiguredListingProviders();
  }
  const withoutComposite = [...new Set(slugs.filter((s) => s !== "composite"))];
  return withoutComposite.length > 0 ? withoutComposite : ["mock"];
}

/**
 * Resolver for Deal Finder: optional URL override replaces env LISTING_PROVIDERS when explicit slugs chosen.
 */
export function resolveListingProvidersForDealFinder(overrideSlugList: string[] | null): {
  chainIds: string[];
  providers: ListingProvider[];
  isMultiProvider: boolean;
} {
  const fromEnv = parseConfiguredListingProviders();

  const chainIds =
    overrideSlugList == null
      ? [...fromEnv]
      : chainFromOverrideSlugs(overrideSlugList);

  const uniqueLogical = [...new Set(chainIds.map((id) => id.trim().toLowerCase()).filter(Boolean))];
  const finalIds = uniqueLogical.length ? uniqueLogical : ["mock"];
  const providers = resolveListingProvidersByIds(finalIds);

  return {
    chainIds: finalIds,
    providers,
    isMultiProvider: finalIds.length > 1,
  };
}

export function slugListToQueryParam(chainIds: string[]): string {
  return chainIds.join("+");
}
