import type { LeadInput } from "@/lib/leadScoring";
import type { RawListing } from "@/lib/providers/types";

const DISTRESS_KEYWORDS: Array<{ match: RegExp; label: string }> = [
  { match: /\bas-?is\b/i, label: "as-is" },
  { match: /\bhandyman\b/i, label: "handyman special" },
  { match: /\bfixer\b|\bfixer upper\b/i, label: "fixer upper" },
  { match: /\bneeds tlc\b|\btlc\b/i, label: "needs TLC" },
  { match: /\bestate sale\b/i, label: "estate sale" },
  { match: /\bforeclosure\b|\bpre-?foreclosure\b/i, label: "foreclosure" },
  { match: /\bbank owned\b|\breo\b/i, label: "bank owned" },
  { match: /\bmotivated seller\b/i, label: "motivated seller" },
  { match: /\bprice reduced\b|\bprice cut\b|\breduced\b/i, label: "price reduced" },
  { match: /\bvacant\b/i, label: "vacant" },
];

export function extractDistressSignals(description: string | null | undefined): string[] {
  if (!description) {
    return [];
  }

  const found = new Set<string>();
  for (const { match, label } of DISTRESS_KEYWORDS) {
    if (match.test(description)) {
      found.add(label);
    }
  }

  return [...found];
}

/**
 * Heuristic ARV when the provider does not supply one: list price scaled for a light value-add narrative.
 * Real integrations should replace this with model comps or API AVM fields.
 */
function heuristicArv(listing: RawListing) {
  const price = listing.price ?? 0;
  if (price <= 0) {
    return null;
  }

  const distress = extractDistressSignals(listing.description);
  const discount = distress.length >= 2 ? 1.32 : distress.length === 1 ? 1.24 : 1.18;
  return Math.round(price * discount);
}

/**
 * Map a provider-agnostic raw listing into the lead shape consumed by `scoreLead` / `rankLeads`.
 */
export function normalizeListingToLead(listing: RawListing): LeadInput {
  const distressSignals = extractDistressSignals(listing.description);
  const estimatedArv = heuristicArv(listing);
  const price = listing.price ?? null;
  const estimatedEquity = estimatedArv && price ? Math.max(estimatedArv - price, 0) : null;
  const riskFlags = estimatedArv ? null : "Missing ARV from provider — heuristic unavailable";

  return {
    source: listing.source,
    listingUrl: listing.listingUrl,
    askingPrice: price,
    estimatedArv,
    estimatedEquity,
    daysOnMarket: listing.daysOnMarket,
    distressSignals,
    riskFlags,
    market: null,
    property: {
      address: listing.address,
      city: listing.city,
      stateProvince: listing.region,
      postalCode: listing.postalCode,
      country: listing.country === "CA" ? "Canada" : "USA",
      squareFootage: listing.squareFootage,
      beds: listing.beds,
      baths: listing.baths,
      yearBuilt: null,
    },
  };
}

export function listingResultKey(listing: RawListing) {
  return `${listing.source}:${listing.sourceId}`;
}

export function buildLeadNotesFromListing(listing: RawListing) {
  const parts = [
    listing.listingUrl ? `Listing: ${listing.listingUrl}` : null,
    listing.description ? `Description: ${listing.description}` : null,
    `Property type: ${listing.propertyType}`,
  ].filter(Boolean);

  return parts.join("\n\n");
}
