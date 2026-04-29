import { underwriteDeal, type UnderwritingSettings } from "@/lib/analysis";
import { isActionableDeal } from "@/lib/actionLayer";
import { leadToDealInput, rankOpportunityScore, scoreLead, type RankedLeadOpportunity } from "@/lib/leadScoring";
import { normalizeListingToLead } from "@/lib/normalizeListing";
import { getListingProvider } from "@/lib/providers/registry";
import type { ListingSearchInput } from "@/lib/providers/types";

const FINDER_MIN_OPPORTUNITY_SCORE = 60;
const FINDER_MIN_PROJECTED_PROFIT = 20_000;
const FINDER_MAX_RESULTS = 10;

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
      isActionable: isActionableDeal(underwriting),
    };

    return { listing, opportunity };
  });

  const filtered = rows
    .filter(
      ({ opportunity }) =>
        opportunity.score.opportunityScore > FINDER_MIN_OPPORTUNITY_SCORE &&
        opportunity.underwriting.projectedNetProfit > FINDER_MIN_PROJECTED_PROFIT,
    )
    .sort((a, b) => b.opportunity.rankingScore - a.opportunity.rankingScore);

  return filtered.slice(0, FINDER_MAX_RESULTS);
}
