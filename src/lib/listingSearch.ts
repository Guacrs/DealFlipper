import { underwriteDeal, type UnderwritingSettings } from "@/lib/analysis";
import { getArvProvider } from "@/lib/arvProviders/registry";
import type { ArvEstimate } from "@/lib/arvProviders/types";
import { isActionableDeal } from "@/lib/actionLayer";
import {
  applyFinderListingScoreAdjustments,
  leadArvGapRatio,
  leadToDealInput,
  rankOpportunityScore,
  scoreLead,
  type RankedLeadOpportunity,
} from "@/lib/leadScoring";
import { normalizeListingToLead } from "@/lib/normalizeListing";
import { getListingProvider } from "@/lib/providers/registry";
import type { ListingCountry, ListingSearchInput } from "@/lib/providers/types";

const FINDER_MIN_OPPORTUNITY_SCORE = 60;
const FINDER_MIN_PROJECTED_PROFIT = 20_000;
const FINDER_MIN_ARV_GAP_RATIO = 0.15;
const FINDER_MAX_RESULTS = 10;

export type RankedListingOpportunity = {
  listing: import("@/lib/providers/types").RawListing;
  opportunity: RankedLeadOpportunity;
  arvEstimate: ArvEstimate;
};

export type RejectedListingOpportunity = RankedListingOpportunity & {
  rejectionReasons: string[];
  arvGapRatio: number;
};

export type ListingSearchResult = {
  accepted: RankedListingOpportunity[];
  rejected: RejectedListingOpportunity[];
};

/**
 * Fetches raw listings from the configured provider, normalizes to leads, scores, underwrites, and ranks.
 */
export async function searchAndRankListings(
  input: ListingSearchInput,
  settings: UnderwritingSettings,
): Promise<ListingSearchResult> {
  const provider = getListingProvider();
  const arvProvider = getArvProvider();
  const listings = await provider.searchListings(input);

  const rows = await Promise.all(
    listings.map(async (listing) => {
      const arvEstimate = await arvProvider.estimateArv({
        address: listing.address,
        city: listing.city,
        region: listing.region,
        postalCode: listing.postalCode,
        country: listing.country as ListingCountry,
        squareFootage: listing.squareFootage,
        beds: listing.beds,
        baths: listing.baths,
        propertyType: listing.propertyType,
      });

      const lead = normalizeListingToLead(listing, arvEstimate);
      const underwriting = underwriteDeal(leadToDealInput(lead, settings), settings, [], null, "conservative");
      const baseScore = scoreLead(lead);
      const adjustedOpportunity = applyFinderListingScoreAdjustments(baseScore.opportunityScore, arvEstimate);
      const score = { ...baseScore, opportunityScore: adjustedOpportunity };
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

      return { listing, opportunity, arvEstimate };
    }),
  );

  const accepted: RankedListingOpportunity[] = [];
  const rejected: RejectedListingOpportunity[] = [];

  for (const row of rows) {
    const { listing, opportunity, arvEstimate } = row;
    const rejectionReasons: string[] = [];
    const gap = leadArvGapRatio(opportunity.lead);

    if ((listing.price ?? 0) <= 0) {
      rejectionReasons.push("Missing price");
    }
    if ((listing.squareFootage ?? 0) <= 0) {
      rejectionReasons.push("Missing square footage");
    }
    if (gap <= FINDER_MIN_ARV_GAP_RATIO) {
      rejectionReasons.push("ARV gap too low");
    }
    if (opportunity.score.opportunityScore <= FINDER_MIN_OPPORTUNITY_SCORE) {
      rejectionReasons.push("Opportunity score too low");
    }
    if (opportunity.underwriting.projectedNetProfit <= FINDER_MIN_PROJECTED_PROFIT) {
      rejectionReasons.push("Projected profit too low");
    }

    if (rejectionReasons.length > 0) {
      rejected.push({ listing, opportunity, arvEstimate, rejectionReasons, arvGapRatio: gap });
      continue;
    }

    accepted.push(row);
  }

  accepted.sort((a, b) => b.opportunity.rankingScore - a.opportunity.rankingScore);
  rejected.sort((a, b) => b.opportunity.rankingScore - a.opportunity.rankingScore);

  return {
    accepted: accepted.slice(0, FINDER_MAX_RESULTS),
    rejected,
  };
}
