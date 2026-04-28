import { analyzeDeal, type UnderwritingSettings, type UnderwritingSummary } from "@/lib/analysis";
import type { DealRecord } from "@/lib/deals";
import { compsToUnderwritingInput, dealToUnderwritingInput, marketToUnderwritingInput } from "@/lib/mappers";

export type RankedDeal = {
  deal: DealRecord;
  analysis: UnderwritingSummary;
  finalRankScore: number;
};

export function calculateFinalRankScore(analysis: UnderwritingSummary) {
  // Ranking formula: reward quality and confidence while directly penalizing fragility.
  return Math.round(
    analysis.dealScore - (analysis.fragilityScore * 0.5) + (analysis.confidenceScore * 0.2),
  );
}

export function rankDeals(deals: DealRecord[], settings: UnderwritingSettings): RankedDeal[] {
  return deals
    .map((deal) => {
      const analysis = analyzeDeal(
        dealToUnderwritingInput(deal),
        settings,
        compsToUnderwritingInput(deal),
        marketToUnderwritingInput(deal),
      );

      return {
        deal,
        analysis,
        finalRankScore: calculateFinalRankScore(analysis),
      };
    })
    .sort((a, b) => b.finalRankScore - a.finalRankScore);
}
