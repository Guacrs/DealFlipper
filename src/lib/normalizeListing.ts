import type { ArvEstimate } from "@/lib/arvProviders/types";
import type { ArvMergeDecision, LeadInput } from "@/lib/leadScoring";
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
  const desc = listing.description?.toLowerCase() ?? "";
  const hasForeclosure =
    distress.some((s) => s.includes("foreclosure")) || /\bforeclosure\b|\breo\b|\bbank owned\b/i.test(desc);
  const hasEstate = distress.some((s) => s.includes("estate"));
  const hasPriceCut = distress.some((s) => s.includes("price reduced")) || /\bprice reduced\b|\bmajor price\b/i.test(desc);

  // Heuristic exit value until comp/API AVM: strong distress implies larger spread vs. list (still capped).
  let multiplier = 1.12;
  if (distress.length === 0) {
    multiplier = 1.12;
  } else if (distress.length === 1) {
    multiplier = 1.42;
  } else {
    multiplier = 2.25;
  }

  if (hasForeclosure) multiplier *= 1.1;
  if (hasEstate) multiplier *= 1.06;
  if (hasPriceCut) multiplier *= 1.06;

  // Many simultaneous distress signals usually imply a larger spread vs. list until comps prove otherwise.
  if (distress.length >= 4) {
    multiplier = Math.max(multiplier, 2.9);
  } else if (distress.length >= 3) {
    multiplier = Math.max(multiplier, 2.82);
  }

  multiplier = Math.min(multiplier, 2.95);
  return Math.round(price * multiplier);
}

function pickMergedArv(
  arvEstimate: ArvEstimate | null | undefined,
  heuristic: number | null,
): { estimatedArv: number | null; arvMergeDecision: ArvMergeDecision } {
  const providerArv =
    arvEstimate?.estimatedArv && arvEstimate.estimatedArv > 0 ? Math.round(arvEstimate.estimatedArv) : null;
  const src = (arvEstimate?.source ?? "").toLowerCase();
  const isMock = src === "mock" || src === "mock_arv";
  const isTrusted = src === "rentcast" || src === "attom";

  if (providerArv != null && isTrusted) {
    return { estimatedArv: providerArv, arvMergeDecision: "provider" };
  }

  if (providerArv != null && isMock) {
    if (heuristic != null && heuristic > 0) {
      return { estimatedArv: Math.max(providerArv, heuristic), arvMergeDecision: "mock_max" };
    }
    return { estimatedArv: providerArv, arvMergeDecision: "provider" };
  }

  if (providerArv != null) {
    if (heuristic != null && heuristic > 0) {
      return { estimatedArv: Math.min(providerArv, heuristic), arvMergeDecision: "conservative_min" };
    }
    return { estimatedArv: providerArv, arvMergeDecision: "provider" };
  }

  if (heuristic != null && heuristic > 0) {
    return { estimatedArv: heuristic, arvMergeDecision: "heuristic" };
  }

  return { estimatedArv: null, arvMergeDecision: "heuristic" };
}

/**
 * Map a provider-agnostic raw listing into the lead shape consumed by `scoreLead` / `rankLeads`.
 * ARV merge depends on provider: mock uses max(AVM, heuristic); trusted AVM uses provider only; unknown uses min when both exist.
 */
export function normalizeListingToLead(listing: RawListing, arvEstimate?: ArvEstimate | null): LeadInput {
  const distressSignals = extractDistressSignals(listing.description);
  const heuristic = heuristicArv(listing);
  const { estimatedArv, arvMergeDecision } = pickMergedArv(arvEstimate ?? null, heuristic);
  const price = listing.price ?? null;
  const estimatedEquity = estimatedArv && price ? Math.max(estimatedArv - price, 0) : null;
  const riskFlags = estimatedArv ? null : "Missing ARV — no AVM/heuristic available";

  return {
    source: listing.source,
    listingUrl: listing.listingUrl,
    askingPrice: price,
    estimatedArv,
    estimatedEquity,
    arvMergeDecision,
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

export function formatArvEstimateNotes(estimate: ArvEstimate, arvMergeDecision?: ArvMergeDecision | null) {
  const lines = [
    `ARV provider: ${estimate.source}`,
    estimate.estimatedArv ? `Estimated ARV: ${Math.round(estimate.estimatedArv).toLocaleString()}` : "Estimated ARV: unavailable",
    `ARV confidence (provider): ${estimate.confidence}/100`,
  ];

  if (arvMergeDecision) {
    lines.push(`ARV merge: ${arvMergeDecision}`);
  }

  if (estimate.lowArv && estimate.highArv) {
    lines.push(`ARV range: ${Math.round(estimate.lowArv).toLocaleString()} – ${Math.round(estimate.highArv).toLocaleString()}`);
  }

  if (estimate.notes?.length) {
    lines.push(`Notes: ${estimate.notes.join(" ")}`);
  }

  return lines.join("\n");
}
