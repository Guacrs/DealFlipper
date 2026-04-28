import { analyzeDeal, type UnderwritingSettings, type UnderwritingSummary } from "@/lib/analysis";
import { actionPriority, deriveActionLabel } from "@/lib/actionLayer";
import type { DealRecord } from "@/lib/deals";
import { compsToUnderwritingInput, dealToUnderwritingInput, marketToUnderwritingInput } from "@/lib/mappers";

export type RankedDeal = {
  deal: DealRecord;
  analysis: UnderwritingSummary;
  finalRankScore: number;
  actionLabel: ReturnType<typeof deriveActionLabel>;
};

export function calculateFinalRankScore(analysis: UnderwritingSummary) {
  // Ranking formula: reward quality and confidence while directly penalizing fragility.
  let score = Math.round(
    analysis.dealScore - (analysis.fragilityScore * 0.5) + (analysis.confidenceScore * 0.2),
  );

  // Hard penalties ensure uncertain and brittle deals are deprioritized.
  if (analysis.fragilityScore > 80) score *= 0.7;
  if (analysis.confidenceScore < 50) score *= 0.8;

  return Math.round(score);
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
      const actionLabel = deriveActionLabel(analysis);

      return {
        deal,
        analysis,
        finalRankScore: calculateFinalRankScore(analysis),
        actionLabel,
      };
    })
    .sort((a, b) => actionPriority(b.actionLabel) - actionPriority(a.actionLabel) || b.finalRankScore - a.finalRankScore);
}
