import type { Recommendation, UnderwritingSummary } from "@/lib/analysis";

export type ActionLabel = "Call" | "Offer" | "Review" | "Pass";

function recommendationRank(recommendation: Recommendation) {
  return { Pass: 0, Review: 1, Offer: 2 }[recommendation];
}

export function deriveActionLabel(summary: UnderwritingSummary): ActionLabel {
  if (summary.recommendation === "Pass") {
    return "Pass";
  }

  if (summary.hardStopReasons.length > 0) {
    return "Pass";
  }

  if (summary.recommendation === "Offer" && summary.fragilityScore < 60 && summary.confidenceScore >= 65) {
    return "Call";
  }

  if (summary.recommendation === "Offer") {
    return "Offer";
  }

  if (summary.confidenceScore < 50 || summary.fragilityScore >= 80) {
    return "Pass";
  }

  return "Review";
}

export function actionPriority(action: ActionLabel) {
  return { Call: 3, Offer: 2, Review: 1, Pass: 0 }[action];
}

export function actionFromRecommendation(recommendation: Recommendation): ActionLabel {
  if (recommendationRank(recommendation) >= 2) return "Offer";
  if (recommendationRank(recommendation) >= 1) return "Review";
  return "Pass";
}

/** True when underwriting says Offer with tolerable fragility and enough data confidence. */
export function isActionableDeal(summary: UnderwritingSummary): boolean {
  return (
    summary.recommendation === "Offer" &&
    summary.fragilityScore < 65 &&
    summary.confidenceScore > 60
  );
}
