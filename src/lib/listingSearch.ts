import { underwriteDeal, type UnderwritingSettings } from "@/lib/analysis";
import { leadToDealInput, rankOpportunityScore, scoreLead, type RankedLeadOpportunity } from "@/lib/leadScoring";
import { normalizeListingToLead } from "@/lib/normalizeListing";
import { getListingProvider } from "@/lib/providers/registry";
import type { ListingSearchInput } from "@/lib/providers/types";

export type RankedListingOpportunity = {
  listing: import("@/lib/providers/types").RawListing;
  opportunity: RankedLeadOpportunity;
};

/**
 * Fetches raw listings from the configured provider, normalizes to leads, scores, underwrites, and ranks.
 */
export async function searchAndRankListings(
  input: ListingSearchInput,
  settings: UnderwritingSettings,
): Promise<RankedListingOpportunity[]> {
  const provider = getListingProvider();
  const listings = await provider.searchListings(input);

  const rows = listings.map((listing) => {
    const lead = normalizeListingToLead(listing);
    const underwriting = underwriteDeal(leadToDealInput(lead, settings), settings, [], null, "conservative");
    const score = scoreLead(lead);
    const rankingScore = rankOpportunityScore(score, underwriting);

    const opportunity: RankedLeadOpportunity = {
      lead,
      score,
      leadScore: score,
      underwriting,
      rankScore: rankingScore,
      rankingScore,
    };

    return { listing, opportunity };
  });

  return rows.sort((a, b) => b.opportunity.rankingScore - a.opportunity.rankingScore);
}
