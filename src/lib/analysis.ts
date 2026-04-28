import { getRegionMultiplier } from "@/config/rehabMultipliers";

export type RehabLevel = "light" | "medium" | "heavy" | "gut";
export type FinancingType = "cash" | "hard_money" | "private_loan";
export type DealStage = "New" | "Analyzing" | "Offer" | "Closed" | "Passed";
export type Recommendation = "Offer" | "Review" | "Pass";
export type UnderwritingMode = "aggressive" | "standard" | "conservative";

export type UnderwritingSettings = {
  rehabLightPerSqft: number;
  rehabMediumPerSqft: number;
  rehabHeavyPerSqft: number;
  rehabGutPerSqft: number;
  targetRoiPercent: number;
  minimumProfit: number;
  arvRuleLowPercent: number;
  arvRuleBasePercent: number;
  arvRuleHighPercent: number;
  defaultHoldingMonths: number;
  monthlyHoldingCost: number;
  defaultClosingCostPercent: number;
  defaultSellingCostPercent: number;
  defaultContingencyPercent: number;
  hardMoneyInterestRate: number;
  hardMoneyPoints: number;
  privateLoanInterestRate: number;
  privateLoanPoints: number;
  defaultDownPaymentPercent: number;
};

export const fallbackSettings: UnderwritingSettings = {
  rehabLightPerSqft: 20,
  rehabMediumPerSqft: 40,
  rehabHeavyPerSqft: 65,
  rehabGutPerSqft: 90,
  targetRoiPercent: 15,
  minimumProfit: 25000,
  arvRuleLowPercent: 65,
  arvRuleBasePercent: 70,
  arvRuleHighPercent: 75,
  defaultHoldingMonths: 6,
  monthlyHoldingCost: 750,
  defaultClosingCostPercent: 2,
  defaultSellingCostPercent: 6,
  defaultContingencyPercent: 10,
  hardMoneyInterestRate: 12,
  hardMoneyPoints: 2,
  privateLoanInterestRate: 10,
  privateLoanPoints: 1,
  defaultDownPaymentPercent: 20,
};

export type DealInput = {
  id?: string;
  propertyAddress: string;
  city: string;
  region: string;
  postalCode?: string | null;
  country: string;
  askingPrice: number;
  squareFootage: number | null;
  beds: number | null;
  baths: number | null;
  yearBuilt: number | null;
  estimatedArv: number | null;
  rehabLevel: RehabLevel;
  manualRehabEstimate: number | null;
  holdingPeriodMonths: number;
  financingType: FinancingType;
  interestRate: number;
  loanPoints: number;
  downPaymentPercent: number;
  closingCostPercent: number;
  sellingCostPercent: number;
  contingencyPercent: number;
  notes?: string | null;
};

export type ComparableSaleInput = {
  id?: string;
  address?: string;
  soldPrice: number;
  soldDate: Date | string;
  squareFootage: number | null;
  distanceMiles: number | null;
  adjustments: number;
  adjustedValue: number | null;
};

export type MarketMetricInput = {
  medianPricePerSqft: number;
  averageDaysOnMarket: number;
  priceTrendPercent: number;
  averageRent: number | null;
} | null;

export type RiskFlag = {
  severity: "high" | "medium" | "low";
  message: string;
};

export type OfferAnalysis = {
  offerPrice: number;
  closingCosts: number;
  contingencyCosts: number;
  downPayment: number;
  financedAmount: number;
  holdingCosts: number;
  financingCosts: number;
  sellingCosts: number;
  totalProjectCost: number;
  projectedNetProfit: number;
  roi: number;
  annualizedROI: number;
  monthlyProfitVelocity: number;
  breakEvenSalePrice: number;
};

export type CompArvSummary = {
  calculatedArv: number | null;
  lowArv: number | null;
  highArv: number | null;
  confidence: number;
  compCount: number;
};

export type ScenarioResult = {
  label: string;
  arv: number;
  rehabEstimate: number;
  projectedNetProfit: number;
  roi: number;
  annualizedROI: number;
  monthlyProfitVelocity: number;
};

export type LiquidityAdjustedArv = {
  rawArv: number;
  liquidityAdjustedArv: number;
  liquidityAdjustmentPercent: number;
  adjustmentReasons: string[];
};

export type ArvTrustAdjustment = {
  trustedArv: number;
  trustAdjustmentPercent: number;
  adjustmentReasons: string[];
};

export type AssumptionType = "ARV" | "Rehab" | "Hold" | "Liquidity";

export type DealAssumption = {
  type: AssumptionType;
  value: number;
  confidence: number;
};

export type AssumptionStressTest = {
  assumptionType: AssumptionType;
  label: string;
  value: number;
  projectedNetProfit: number;
  roi: number;
  profitImpact: number;
  roiImpact: number;
};

export type DealDecisionInput = {
  baseRecommendation: Recommendation;
  projectedNetProfit: number;
  worstCaseProfit: number;
  fragilityScore?: number;
  confidenceScore: number;
  hasArv: boolean;
  compCount: number;
  askingPrice: number;
  maxOffer: number;
  rehabEstimate: number;
  arv: number;
  market: MarketMetricInput;
  roi: number;
  targetRoiPercent: number;
  minimumProfit: number;
  warningReasons?: string[];
};

export type DealDecision = {
  recommendation: Recommendation;
  hardStopReasons: string[];
  warningReasons: string[];
};

export type UnderwritingSnapshot = {
  analyzedAt: string;
  mode: UnderwritingMode;
  inputs: DealInput;
  adjustedInputs: DealInput;
  settingsUsed: UnderwritingSettings;
  rawArv: number;
  trustedArv: number;
  liquidityAdjustedArv: number;
  rehabEstimate: number;
  baseOfferAnalysis: OfferAnalysis;
  maxOffers: Record<string, number>;
  confidenceAdjustedMaxOffers: Record<string, number>;
  finalMaxOffer: number;
  sensitivity: ScenarioResult[];
  riskFlags: RiskFlag[];
  confidenceScore: number;
  riskScore: number;
  dealScore: number;
  finalRecommendation: Recommendation;
  hardStopReasons: string[];
  warningReasons: string[];
  assumptions: DealAssumption[];
  assumptionStressTests: AssumptionStressTest[];
  fragilityScore: number;
  dealExplanation: string;
  breakEvenArv: number;
  targetArv: number;
  worstCaseOutcome: number;
};

export type UnderwritingSummary = {
  mode: UnderwritingMode;
  rehabEstimate: number;
  baseRehabEstimate: number;
  regionMultiplier: number;
  arv: number;
  rawArv: number;
  trustedArv: number;
  arvTrustAdjustmentPercent: number;
  arvTrustAdjustmentReasons: string[];
  liquidityAdjustedArv: number;
  liquidityAdjustmentPercent: number;
  liquidityAdjustmentReasons: string[];
  compArv: CompArvSummary;
  baseOfferAnalysis: OfferAnalysis;
  maxOffers: Record<string, number>;
  confidenceAdjustedMaxOffers: Record<string, number>;
  baseMaxOffer: number;
  confidenceAdjustedMaxOffer: number;
  fragilityMultiplier: number;
  finalMaxOffer: number;
  sensitivity: ScenarioResult[];
  rehabOverruns: ScenarioResult[];
  arvUncertainty: ScenarioResult[];
  worstCaseProfit: number;
  worstCaseROI: number;
  downsideRiskPercent: number;
  dealScore: number;
  riskScore: number;
  confidenceScore: number;
  recommendation: Recommendation;
  hardStopReasons: string[];
  warningReasons: string[];
  assumptions: DealAssumption[];
  assumptionStressTests: AssumptionStressTest[];
  fragilityScore: number;
  dealExplanation: string;
  breakEvenArv: number;
  targetArv: number;
  worstCaseOutcome: number;
  riskFlags: RiskFlag[];
  underwritingSnapshot: UnderwritingSnapshot;
  summary: {
    stage: DealStage;
    projectedProfit: number;
    roi: number;
    annualizedROI: number;
    monthlyProfitVelocity: number;
    maxOffer: number;
    baseMaxOffer: number;
    finalMaxOffer: number;
    confidence: number;
    confidenceFactor: number;
  };
  underwritingSummary: string;
  projectedNetProfit: number;
  roi: number;
  annualizedROI: number;
  monthlyProfitVelocity: number;
  closingCosts: number;
  holdingCosts: number;
  financingCosts: number;
  sellingCosts: number;
  totalProjectCost: number;
  breakEvenSalePrice: number;
  maxOffer65: number;
  maxOffer70: number;
  maxOffer75: number;
  arvRange: { low: number; high: number };
  calculatedArv: number;
  arvConfidenceLevel: "High" | "Medium" | "Low";
  compAnalysis: {
    comps: Array<ComparableSaleInput & { id?: string; address?: string; weight: number; adjustedValue: number }>;
  };
};

export const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
const pct = (value: number) => value / 100;

export function rehabRateForLevel(settings: UnderwritingSettings, level: RehabLevel) {
  return {
    light: settings.rehabLightPerSqft,
    medium: settings.rehabMediumPerSqft,
    heavy: settings.rehabHeavyPerSqft,
    gut: settings.rehabGutPerSqft,
  }[level];
}

export function calculateRehabEstimate(deal: DealInput, settings: UnderwritingSettings) {
  if (deal.manualRehabEstimate && deal.manualRehabEstimate > 0) {
    return {
      rehabEstimate: deal.manualRehabEstimate,
      baseRehabEstimate: deal.manualRehabEstimate,
      regionMultiplier: getRegionMultiplier(deal.region),
    };
  }

  const squareFootage = deal.squareFootage ?? 0;
  const regionMultiplier = getRegionMultiplier(deal.region);
  // Formula: rehab sqft x configured tier rate x regional labor/material multiplier.
  const baseRehabEstimate = squareFootage * rehabRateForLevel(settings, deal.rehabLevel);

  return {
    rehabEstimate: baseRehabEstimate * regionMultiplier,
    baseRehabEstimate,
    regionMultiplier,
  };
}

export function calculateWeightedCompArv(
  deal: DealInput,
  comps: ComparableSaleInput[] = [],
): CompArvSummary {
  const validComps = comps.filter((comp) => comp.soldPrice > 0 && (comp.adjustedValue ?? comp.soldPrice) > 0);

  if (!validComps.length) {
    return { calculatedArv: null, lowArv: null, highArv: null, confidence: 0, compCount: 0 };
  }

  const now = Date.now();
  const weighted = validComps.map((comp) => {
    const adjustedValue = comp.adjustedValue ?? comp.soldPrice + comp.adjustments;
    const soldAt = typeof comp.soldDate === "string" ? new Date(comp.soldDate) : comp.soldDate;
    const monthsOld = Math.max((now - soldAt.getTime()) / (1000 * 60 * 60 * 24 * 30), 0);
    // Weight formula: nearer, newer, and more similarly sized comps receive higher influence.
    const distanceWeight = 1 / (1 + (comp.distanceMiles ?? 1));
    const recencyWeight = 1 / (1 + monthsOld / 6);
    const sqftDelta = deal.squareFootage && comp.squareFootage ? Math.abs(comp.squareFootage - deal.squareFootage) / deal.squareFootage : 0.35;
    const sqftWeight = 1 / (1 + sqftDelta * 2);
    const weight = distanceWeight * recencyWeight * sqftWeight;
    return { adjustedValue, weight };
  });

  const weightTotal = weighted.reduce((sum, comp) => sum + comp.weight, 0);
  const calculatedArv = weighted.reduce((sum, comp) => sum + comp.adjustedValue * comp.weight, 0) / weightTotal;
  const values = weighted.map((comp) => comp.adjustedValue).sort((a, b) => a - b);
  const spread = values[values.length - 1] - values[0];
  const spreadPenalty = calculatedArv > 0 ? clamp((spread / calculatedArv) * 35, 0, 35) : 35;
  const compCountScore = clamp(validComps.length / 4 * 45, 0, 45);
  const avgWeight = clamp((weightTotal / validComps.length) * 40, 0, 20);

  return {
    calculatedArv,
    lowArv: values[0],
    highArv: values[values.length - 1],
    confidence: Math.round(clamp(compCountScore + avgWeight + 35 - spreadPenalty)),
    compCount: validComps.length,
  };
}

export function weightedCompDetails(deal: DealInput, comps: Array<ComparableSaleInput & { id?: string; address?: string }> = []) {
  const now = Date.now();
  const rows = comps
    .filter((comp) => comp.soldPrice > 0)
    .map((comp) => {
      const adjustedValue = comp.adjustedValue ?? comp.soldPrice + comp.adjustments;
      const soldAt = typeof comp.soldDate === "string" ? new Date(comp.soldDate) : comp.soldDate;
      const monthsOld = Math.max((now - soldAt.getTime()) / (1000 * 60 * 60 * 24 * 30), 0);
      const distanceWeight = 1 / (1 + (comp.distanceMiles ?? 1));
      const recencyWeight = 1 / (1 + monthsOld / 6);
      const sqftDelta = deal.squareFootage && comp.squareFootage ? Math.abs(comp.squareFootage - deal.squareFootage) / deal.squareFootage : 0.35;
      const sqftWeight = 1 / (1 + sqftDelta * 2);
      return { ...comp, adjustedValue, weight: distanceWeight * recencyWeight * sqftWeight };
    });
  const totalWeight = rows.reduce((sum, comp) => sum + comp.weight, 0) || 1;
  return rows.map((comp) => ({ ...comp, weight: comp.weight / totalWeight }));
}

export function calculateLiquidityAdjustedArv(arv: number, market: MarketMetricInput): LiquidityAdjustedArv {
  const adjustmentReasons: string[] = [];
  let liquidityAdjustmentPercent = 0;

  if (!market || arv <= 0) {
    return {
      rawArv: arv,
      liquidityAdjustedArv: arv,
      liquidityAdjustmentPercent,
      adjustmentReasons,
    };
  }

  if (market.averageDaysOnMarket > 120) {
    liquidityAdjustmentPercent += 8;
    adjustmentReasons.push("Market DOM above 120 days reduced ARV by 8%");
  } else if (market.averageDaysOnMarket >= 76) {
    liquidityAdjustmentPercent += 5;
    adjustmentReasons.push("Market DOM between 76 and 120 days reduced ARV by 5%");
  } else if (market.averageDaysOnMarket >= 45) {
    liquidityAdjustmentPercent += 2;
    adjustmentReasons.push("Market DOM between 45 and 75 days reduced ARV by 2%");
  }

  if (market.priceTrendPercent < -5) {
    liquidityAdjustmentPercent += 6;
    adjustmentReasons.push("Price trend below -5% reduced ARV by 6%");
  } else if (market.priceTrendPercent < -2) {
    liquidityAdjustmentPercent += 3;
    adjustmentReasons.push("Price trend below -2% reduced ARV by 3%");
  }

  return {
    rawArv: arv,
    liquidityAdjustedArv: arv * (1 - pct(liquidityAdjustmentPercent)),
    liquidityAdjustmentPercent,
    adjustmentReasons,
  };
}

function calculateArvTrustAdjustment(compArv: CompArvSummary) {
  if (!compArv.calculatedArv) {
    return {
      trustedArvMultiplier: 0.9,
      arvTrustAdjustmentPercent: 10,
      arvTrustAdjustmentReasons: ["No comp-based ARV reduced ARV by 10%"],
    };
  }

  if (compArv.compCount < 3) {
    return {
      trustedArvMultiplier: 0.95,
      arvTrustAdjustmentPercent: 5,
      arvTrustAdjustmentReasons: ["Fewer than 3 comps reduced ARV by 5%"],
    };
  }

  return {
    trustedArvMultiplier: 1,
    arvTrustAdjustmentPercent: 0,
    arvTrustAdjustmentReasons: [] as string[],
  };
}

function recommendationRank(recommendation: Recommendation) {
  return { Pass: 0, Review: 1, Offer: 2 }[recommendation];
}

function recommendationFromRank(rank: number): Recommendation {
  if (rank >= 2) return "Offer";
  if (rank >= 1) return "Review";
  return "Pass";
}

function downgradeRecommendation(recommendation: Recommendation) {
  return recommendationFromRank(recommendationRank(recommendation) - 1);
}

export function analyzeOffer(
  deal: DealInput,
  settings: UnderwritingSettings,
  offerPrice: number,
  arv: number,
  rehabEstimate: number,
): OfferAnalysis {
  // Closing cost formula: candidate offer price x configured buyer closing percentage.
  const closingCosts = offerPrice * pct(deal.closingCostPercent || settings.defaultClosingCostPercent);
  // Contingency formula is included in project cost through rehab reserve, not lender principal.
  const contingencyCosts = rehabEstimate * pct(deal.contingencyPercent || settings.defaultContingencyPercent);
  // Selling cost formula: projected exit value x configured disposition percentage.
  const sellingCosts = arv * pct(deal.sellingCostPercent || settings.defaultSellingCostPercent);
  // Down payment formula: cash purchases fund the full offer; loans fund configured equity only.
  const downPayment = deal.financingType === "cash" ? offerPrice : offerPrice * pct(deal.downPaymentPercent || settings.defaultDownPaymentPercent);
  // Financed amount formula: offer less cash down, floored at zero.
  const financedAmount = deal.financingType === "cash" ? 0 : Math.max(offerPrice - downPayment, 0);
  // Holding cost formula: configured monthly overhead plus loan interest over the hold period.
  const holdingCosts = settings.monthlyHoldingCost * deal.holdingPeriodMonths + financedAmount * pct(deal.interestRate) * (deal.holdingPeriodMonths / 12);
  // Financing cost formula: upfront lender points x financed principal.
  const financingCosts = financedAmount * pct(deal.loanPoints);
  // Total project cost formula: purchase + rehab + reserve + transaction + carry + debt + sale costs.
  const totalProjectCost = offerPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts + sellingCosts;
  // Profit formula: expected resale value minus total all-in project cost.
  const projectedNetProfit = arv - totalProjectCost;
  // ROI formula: profit divided by investor cash basis; debt principal is excluded from cash invested.
  const cashInvested = deal.financingType === "cash"
    ? offerPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + sellingCosts
    : downPayment + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts + sellingCosts;
  const roi = cashInvested > 0 ? projectedNetProfit / cashInvested * 100 : 0;
  const safeHoldMonths = deal.holdingPeriodMonths > 0 ? deal.holdingPeriodMonths : 1;
  // Annualized ROI formula: simple project ROI normalized by expected hold duration.
  const annualizedROI = roi * (12 / safeHoldMonths);
  // Monthly profit velocity formula: projected net profit divided by expected hold duration.
  const monthlyProfitVelocity = projectedNetProfit / safeHoldMonths;
  // Break-even formula: non-selling costs grossed up by sale-cost percentage.
  const nonSellingCosts = offerPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts;
  const breakEvenSalePrice = (deal.sellingCostPercent || settings.defaultSellingCostPercent) >= 100
    ? nonSellingCosts
    : nonSellingCosts / (1 - pct(deal.sellingCostPercent || settings.defaultSellingCostPercent));

  return { offerPrice, closingCosts, contingencyCosts, downPayment, financedAmount, holdingCosts, financingCosts, sellingCosts, totalProjectCost, projectedNetProfit, roi, annualizedROI, monthlyProfitVelocity, breakEvenSalePrice };
}

export function confidenceMultiplier(confidenceScore: number) {
  if (confidenceScore >= 80) return 1;
  if (confidenceScore >= 65) return 0.95;
  if (confidenceScore >= 50) return 0.9;
  if (confidenceScore >= 40) return 0.8;
  return 0;
}

function compReliabilityOfferMultiplier(compCount: number, hasCompBasedArv: boolean) {
  if (!hasCompBasedArv) return 0.85;
  if (compCount < 3) return 0.9;
  return 1;
}

export function evaluateDealDecision(summary: DealDecisionInput): DealDecision {
  const hardStopReasons: string[] = [];
  const warningReasons: string[] = [];

  if (summary.projectedNetProfit < 0) hardStopReasons.push("Projected net profit is negative");
  if (summary.worstCaseProfit < 0) hardStopReasons.push("Worst-case projected profit is negative");
  if (summary.confidenceScore < 40) hardStopReasons.push("Confidence score below 40");
  if (!summary.hasArv && summary.compCount < 3) hardStopReasons.push("ARV is missing and fewer than 3 comps are available");
  if (summary.maxOffer > 0 && summary.askingPrice > summary.maxOffer * 1.1) hardStopReasons.push("Asking price is more than 10% above confidence-adjusted max offer");

  if (summary.confidenceScore >= 40 && summary.confidenceScore <= 60) warningReasons.push("Confidence score is between 40 and 60");
  if (summary.compCount < 3) warningReasons.push("Fewer than 3 comparable sales");
  if (summary.arv > 0 && summary.rehabEstimate > summary.arv * 0.25) warningReasons.push("Rehab estimate above 25% of ARV");
  if (summary.market && summary.market.averageDaysOnMarket > 75) warningReasons.push("Market average days on market above 75");
  if (summary.roi < summary.targetRoiPercent) warningReasons.push("ROI below target");
  if (summary.projectedNetProfit < summary.minimumProfit) warningReasons.push("Projected profit below minimum profit threshold");
  if (summary.fragilityScore && summary.fragilityScore > 70) warningReasons.push("Fragility score above 70");

  let recommendation = hardStopReasons.length > 0 ? "Pass" : summary.baseRecommendation;
  if (summary.fragilityScore && summary.fragilityScore > 85) {
    recommendation = "Pass";
    hardStopReasons.push("Fragility score above 85");
  } else if (summary.worstCaseProfit < 0 && summary.confidenceScore < 70) {
    recommendation = "Pass";
    if (!hardStopReasons.includes("Worst-case profit is negative with confidence below 70")) {
      hardStopReasons.push("Worst-case profit is negative with confidence below 70");
    }
  } else if (summary.fragilityScore && summary.fragilityScore > 70) {
    recommendation = downgradeRecommendation(recommendation);
  } else if (hardStopReasons.length === 0 && warningReasons.length >= 3) {
    recommendation = downgradeRecommendation(recommendation);
  }

  return {
    recommendation,
    hardStopReasons,
    warningReasons,
  };
}

function solveMaxOffer(deal: DealInput, settings: UnderwritingSettings, arv: number, rehabEstimate: number, rulePercent: number) {
  let low = 0;
  let high = Math.max(arv, deal.askingPrice, 1);
  for (let i = 0; i < 32; i += 1) {
    const offer = (low + high) / 2;
    const analysis = analyzeOffer(deal, settings, offer, arv, rehabEstimate);
    const allowedCost = arv * pct(rulePercent);
    if (analysis.totalProjectCost <= allowedCost) {
      low = offer;
    } else {
      high = offer;
    }
  }
  return Math.max(low, 0);
}

function applyDealScoreCaps(score: number, confidenceScore: number, compCount: number, worstCaseProfit: number) {
  let cappedScore = score;
  if (confidenceScore < 50) cappedScore = Math.min(cappedScore, 60);
  if (compCount < 3) cappedScore = Math.min(cappedScore, 70);
  if (worstCaseProfit < 0) cappedScore = Math.min(cappedScore, 65);
  return Math.round(clamp(cappedScore));
}

function applyUnderwritingMode(deal: DealInput, mode: UnderwritingMode): DealInput {
  const extraHoldMonths = mode === "conservative" ? 2 : mode === "aggressive" ? -1 : 0;

  return {
    ...deal,
    holdingPeriodMonths: Math.max(1, deal.holdingPeriodMonths + extraHoldMonths),
  };
}

function modeArvMultiplier(mode: UnderwritingMode) {
  if (mode === "conservative") return 0.93;
  if (mode === "aggressive") return 1.02;
  return 1;
}

function modeRehabMultiplier(mode: UnderwritingMode) {
  if (mode === "conservative") return 1.12;
  if (mode === "aggressive") return 0.97;
  return 1;
}

function scenario(deal: DealInput, settings: UnderwritingSettings, label: string, arv: number, rehabEstimate: number): ScenarioResult {
  const result = analyzeOffer(deal, settings, deal.askingPrice, arv, rehabEstimate);
  return {
    label,
    arv,
    rehabEstimate,
    projectedNetProfit: result.projectedNetProfit,
    roi: result.roi,
    annualizedROI: result.annualizedROI,
    monthlyProfitVelocity: result.monthlyProfitVelocity,
  };
}

function extractAssumptions(
  arv: number,
  rehabEstimate: number,
  holdingMonths: number,
  compArv: CompArvSummary,
  market: MarketMetricInput,
  liquidityAdjustment: LiquidityAdjustedArv,
): DealAssumption[] {
  const arvConfidence = compArv.calculatedArv ? clamp(compArv.confidence - Math.max(liquidityAdjustment.liquidityAdjustmentPercent * 2, 0)) : 25;
  const rehabConfidence = rehabEstimate > 0 ? 65 : 20;
  const holdingConfidence = holdingMonths > 0 ? clamp(85 - Math.max(holdingMonths - 6, 0) * 6) : 20;
  const liquidityConfidence = market ? clamp(90 - liquidityAdjustment.liquidityAdjustmentPercent * 5) : 45;

  return [
    { type: "ARV", value: arv, confidence: Math.round(arvConfidence) },
    { type: "Rehab", value: rehabEstimate, confidence: Math.round(rehabConfidence) },
    { type: "Hold", value: holdingMonths, confidence: Math.round(holdingConfidence) },
    { type: "Liquidity", value: liquidityAdjustment.liquidityAdjustmentPercent, confidence: Math.round(liquidityConfidence) },
  ];
}

function liquidityStressMultiplier(market: MarketMetricInput) {
  if (!market) return 0.95;
  if (market.averageDaysOnMarket > 120) return 0.9;
  if (market.averageDaysOnMarket > 75) return 0.93;
  return 0.95;
}

function stressTestAssumptions(deal: DealInput, settings: UnderwritingSettings, base: OfferAnalysis, arv: number, rehabEstimate: number, market: MarketMetricInput): AssumptionStressTest[] {
  const run = (assumption: AssumptionType, label: string, stressedArv: number, stressedRehab: number, holdMonths = deal.holdingPeriodMonths) => {
    const stressedDeal = { ...deal, holdingPeriodMonths: Math.max(1, holdMonths) };
    const result = analyzeOffer(stressedDeal, settings, stressedDeal.askingPrice, stressedArv, stressedRehab);
    return {
      assumptionType: assumption,
      label,
      value: assumption === "ARV" ? stressedArv : assumption === "Rehab" ? stressedRehab : holdMonths,
      projectedNetProfit: result.projectedNetProfit,
      roi: result.roi,
      profitImpact: result.projectedNetProfit - base.projectedNetProfit,
      roiImpact: result.roi - base.roi,
    };
  };

  return [
    run("ARV", "ARV -5%", arv * 0.95, rehabEstimate),
    run("ARV", "ARV -10%", arv * 0.9, rehabEstimate),
    run("ARV", "ARV -15%", arv * 0.85, rehabEstimate),
    run("Rehab", "Rehab +10%", arv, rehabEstimate * 1.1),
    run("Rehab", "Rehab +20%", arv, rehabEstimate * 1.2),
    run("Hold", "Hold +2 months", arv, rehabEstimate, deal.holdingPeriodMonths + 2),
    run("Hold", "Hold +4 months", arv, rehabEstimate, deal.holdingPeriodMonths + 4),
    run("Liquidity", "Liquidity stress", arv * liquidityStressMultiplier(market), rehabEstimate),
  ];
}

function calculateFragilityScore(base: OfferAnalysis, stressTests: AssumptionStressTest[], worstCaseProfit: number, compArv: CompArvSummary) {
  const negativeScenarioCount = stressTests.filter((test) => test.projectedNetProfit < 0).length;
  const smallChangeKillsProfit = stressTests.some((test) => ["ARV -5%", "Rehab +10%", "Hold +2 months"].includes(test.label) && test.projectedNetProfit < 0);
  const arvDownside = stressTests
    .filter((test) => test.assumptionType === "ARV")
    .reduce((maxImpact, test) => Math.max(maxImpact, Math.abs(test.profitImpact)), 0);
  const arvSensitivity = base.projectedNetProfit > 0 ? clamp((arvDownside / base.projectedNetProfit) * 35, 0, 35) : 35;
  const negativeScore = clamp(negativeScenarioCount * 10, 0, 35);
  const killScore = smallChangeKillsProfit ? 25 : 0;
  const worstCaseScore = worstCaseProfit < 0 ? 20 : 0;
  const compReliabilityPenalty = !compArv.calculatedArv ? 15 : compArv.compCount < 3 ? 8 : 0;

  return Math.round(clamp(arvSensitivity + negativeScore + killScore + worstCaseScore + compReliabilityPenalty));
}

function fragilityMultiplier(fragilityScore: number) {
  // Formula: every 2 fragility points reduce offer by 1%, capped to avoid negative prices.
  return clamp(1 - fragilityScore / 200, 0, 1);
}

function applyWorstCasePricingPenalty(offer: number, worstCaseProfit: number) {
  return worstCaseProfit < 0 ? offer * 0.9 : offer;
}

function applyFinalOfferDiscounts(offer: number, fragilityScore: number, worstCaseProfit: number) {
  return applyWorstCasePricingPenalty(offer * fragilityMultiplier(fragilityScore), worstCaseProfit);
}

function buildDealExplanation(breakEvenSalePrice: number, targetArv: number) {
  return `Deal breaks below ${Math.round(breakEvenSalePrice).toLocaleString()}. Target outcome requires ${Math.round(targetArv).toLocaleString()}.`;
}

export function underwriteDeal(
  deal: DealInput,
  settings: UnderwritingSettings = fallbackSettings,
  comps: ComparableSaleInput[] = [],
  market: MarketMetricInput = null,
  mode: UnderwritingMode = "standard",
): UnderwritingSummary {
  const modeAdjustedDeal = applyUnderwritingMode(deal, mode);
  const compArv = calculateWeightedCompArv(deal, comps);
  const rawArv = compArv.calculatedArv ?? deal.estimatedArv ?? 0;
  const arvTrustAdjustment = calculateArvTrustAdjustment(compArv);
  const trustedArv = rawArv * arvTrustAdjustment.trustedArvMultiplier;
  const liquidityAdjustment = calculateLiquidityAdjustedArv(trustedArv, market);
  const arv = liquidityAdjustment.liquidityAdjustedArv * modeArvMultiplier(mode);
  const { rehabEstimate: unadjustedRehabEstimate, baseRehabEstimate, regionMultiplier } = calculateRehabEstimate(modeAdjustedDeal, settings);
  const rehabEstimate = unadjustedRehabEstimate * modeRehabMultiplier(mode);
  const baseOfferAnalysis = analyzeOffer(modeAdjustedDeal, settings, modeAdjustedDeal.askingPrice, arv, rehabEstimate);
  const rulePercents = [settings.arvRuleLowPercent, settings.arvRuleBasePercent, settings.arvRuleHighPercent];
  const maxOffers = Object.fromEntries(rulePercents.map((rule) => [`${rule}% ARV`, solveMaxOffer(modeAdjustedDeal, settings, arv, rehabEstimate, rule)]));
  const baseMaxOffer = maxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0;
  const riskFlags = buildRiskFlags(modeAdjustedDeal, settings, market, rehabEstimate, baseMaxOffer, baseOfferAnalysis, compArv, liquidityAdjustment);
  const confidenceScore = calculateConfidenceScore(modeAdjustedDeal, compArv, market);
  const offerConfidenceMultiplier = confidenceMultiplier(confidenceScore) * compReliabilityOfferMultiplier(compArv.compCount, Boolean(compArv.calculatedArv));
  const confidenceAdjustedMaxOffers = Object.fromEntries(
    Object.entries(maxOffers).map(([rule, offer]) => [rule, offer * offerConfidenceMultiplier]),
  );
  const confidenceAdjustedMaxOffer = confidenceAdjustedMaxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0;
  const riskScore = calculateRiskScore(riskFlags, market, liquidityAdjustment);
  const sensitivity = [
    scenario(modeAdjustedDeal, settings, "Best case", arv * 1.05, rehabEstimate * 0.95),
    scenario(modeAdjustedDeal, settings, "Base case", arv, rehabEstimate),
    scenario(modeAdjustedDeal, settings, "Worst case", arv * 0.9, rehabEstimate * 1.2),
    scenario(modeAdjustedDeal, settings, "Liquidity stress", arv * liquidityStressMultiplier(market), rehabEstimate),
  ];
  const worstCase = sensitivity.find((item) => item.label === "Worst case") ?? sensitivity[sensitivity.length - 1];
  const worstCaseProfit = worstCase?.projectedNetProfit ?? 0;
  const worstCaseROI = worstCase?.roi ?? 0;
  const downsideRiskPercent = baseOfferAnalysis.projectedNetProfit > 0
    ? clamp(((baseOfferAnalysis.projectedNetProfit - worstCaseProfit) / baseOfferAnalysis.projectedNetProfit) * 100, 0, 999)
    : worstCaseProfit < 0 ? 100 : 0;
  const baseDealScore = calculateDealScore(modeAdjustedDeal, settings, market, baseOfferAnalysis, riskScore, confidenceScore, confidenceAdjustedMaxOffer);
  // Confidence is applied globally so weak data directly lowers score and recommendation strength.
  const confidenceFactor = confidenceScore / 100;
  const uncappedDealScore = baseDealScore * confidenceFactor;
  const dealScore = applyDealScoreCaps(uncappedDealScore, confidenceScore, compArv.compCount, worstCaseProfit);
  const scoreRecommendation: Recommendation = dealScore >= 75 && riskScore < 55 ? "Offer" : dealScore >= 50 ? "Review" : "Pass";
  const assumptions = extractAssumptions(arv, rehabEstimate, modeAdjustedDeal.holdingPeriodMonths, compArv, market, liquidityAdjustment);
  const assumptionStressTests = stressTestAssumptions(modeAdjustedDeal, settings, baseOfferAnalysis, arv, rehabEstimate, market);
  const fragilityScore = calculateFragilityScore(baseOfferAnalysis, assumptionStressTests, worstCaseProfit, compArv);
  const fragilityMultiplierValue = fragilityMultiplier(fragilityScore);
  const finalMaxOffer = applyFinalOfferDiscounts(confidenceAdjustedMaxOffer, fragilityScore, worstCaseProfit);
  const finalMaxOffers = Object.fromEntries(
    Object.entries(confidenceAdjustedMaxOffers).map(([rule, offer]) => [rule, applyFinalOfferDiscounts(offer, fragilityScore, worstCaseProfit)]),
  );
  const fragilityWarningReasons = fragilityScore > 70 ? [`Fragility score above 70 (${fragilityScore})`] : [];
  const breakEvenArv = baseOfferAnalysis.breakEvenSalePrice;
  const targetArv = Math.max(breakEvenArv + settings.minimumProfit, arv);
  const worstCaseOutcome = worstCaseProfit;
  const dealExplanation = buildDealExplanation(breakEvenArv, targetArv);
  const decision = evaluateDealDecision({
    baseRecommendation: scoreRecommendation,
    projectedNetProfit: baseOfferAnalysis.projectedNetProfit,
    worstCaseProfit,
    fragilityScore,
    confidenceScore,
    hasArv: Boolean(compArv.calculatedArv),
    compCount: compArv.compCount,
    askingPrice: modeAdjustedDeal.askingPrice,
    maxOffer: finalMaxOffer,
    rehabEstimate,
    arv,
    market,
    roi: baseOfferAnalysis.roi,
    targetRoiPercent: settings.targetRoiPercent,
    minimumProfit: settings.minimumProfit,
    warningReasons: fragilityWarningReasons,
  });
  const recommendation = decision.recommendation;
  const maxOffer65 = finalMaxOffers[`${settings.arvRuleLowPercent}% ARV`] ?? 0;
  const maxOffer70 = finalMaxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0;
  const maxOffer75 = finalMaxOffers[`${settings.arvRuleHighPercent}% ARV`] ?? 0;
  const arvConfidenceLevel = confidenceScore >= 75 ? "High" : confidenceScore >= 50 ? "Medium" : "Low";
  const underwritingSummary = `${recommendation}: projected profit is ${Math.round(baseOfferAnalysis.projectedNetProfit).toLocaleString()} with ${baseOfferAnalysis.roi.toFixed(1)}% ROI (${baseOfferAnalysis.annualizedROI.toFixed(1)}% annualized), ${riskScore}/100 risk, ${confidenceScore}/100 confidence, and ${decision.hardStopReasons.length} hard stop(s).`;
  const rehabOverruns = [
    scenario(modeAdjustedDeal, settings, "+10% rehab", arv, rehabEstimate * 1.1),
    scenario(modeAdjustedDeal, settings, "+20% rehab", arv, rehabEstimate * 1.2),
  ];
  const arvUncertainty = [
    scenario(modeAdjustedDeal, settings, "-5% ARV", arv * 0.95, rehabEstimate),
    scenario(modeAdjustedDeal, settings, "-10% ARV", arv * 0.9, rehabEstimate),
    scenario(modeAdjustedDeal, settings, "Liquidity stress", arv * liquidityStressMultiplier(market), rehabEstimate),
  ];
  const underwritingSnapshot: UnderwritingSnapshot = {
    analyzedAt: new Date().toISOString(),
    mode,
    inputs: deal,
    adjustedInputs: modeAdjustedDeal,
    settingsUsed: settings,
    rawArv,
    trustedArv,
    liquidityAdjustedArv: arv,
    rehabEstimate,
    baseOfferAnalysis,
    maxOffers,
    confidenceAdjustedMaxOffers,
    finalMaxOffer,
    sensitivity,
    riskFlags,
    confidenceScore,
    riskScore,
    dealScore,
    finalRecommendation: recommendation,
    hardStopReasons: decision.hardStopReasons,
    warningReasons: decision.warningReasons,
    assumptions,
    assumptionStressTests,
    fragilityScore,
    dealExplanation,
    breakEvenArv,
    targetArv,
    worstCaseOutcome,
  };

  return {
    mode,
    rehabEstimate,
    baseRehabEstimate,
    regionMultiplier,
    arv,
    rawArv,
    trustedArv,
    arvTrustAdjustmentPercent: arvTrustAdjustment.arvTrustAdjustmentPercent,
    arvTrustAdjustmentReasons: arvTrustAdjustment.arvTrustAdjustmentReasons,
    liquidityAdjustedArv: arv,
    liquidityAdjustmentPercent: liquidityAdjustment.liquidityAdjustmentPercent,
    liquidityAdjustmentReasons: liquidityAdjustment.adjustmentReasons,
    compArv,
    baseOfferAnalysis,
    maxOffers,
    confidenceAdjustedMaxOffers,
    baseMaxOffer,
    confidenceAdjustedMaxOffer,
    fragilityMultiplier: fragilityMultiplierValue,
    finalMaxOffer,
    sensitivity,
    rehabOverruns,
    arvUncertainty,
    worstCaseProfit,
    worstCaseROI,
    downsideRiskPercent,
    dealScore,
    riskScore,
    confidenceScore,
    recommendation,
    hardStopReasons: decision.hardStopReasons,
    warningReasons: decision.warningReasons,
    assumptions,
    assumptionStressTests,
    fragilityScore,
    dealExplanation,
    breakEvenArv,
    targetArv,
    worstCaseOutcome,
    riskFlags,
    underwritingSnapshot,
    summary: {
      stage: recommendation === "Offer" ? "Offer" : recommendation === "Pass" ? "Passed" : "Analyzing",
      projectedProfit: baseOfferAnalysis.projectedNetProfit,
      roi: baseOfferAnalysis.roi,
      annualizedROI: baseOfferAnalysis.annualizedROI,
      monthlyProfitVelocity: baseOfferAnalysis.monthlyProfitVelocity,
      maxOffer: finalMaxOffer,
      baseMaxOffer,
      finalMaxOffer,
      confidence: confidenceScore,
      confidenceFactor,
    },
    underwritingSummary,
    projectedNetProfit: baseOfferAnalysis.projectedNetProfit,
    roi: baseOfferAnalysis.roi,
    annualizedROI: baseOfferAnalysis.annualizedROI,
    monthlyProfitVelocity: baseOfferAnalysis.monthlyProfitVelocity,
    closingCosts: baseOfferAnalysis.closingCosts,
    holdingCosts: baseOfferAnalysis.holdingCosts,
    financingCosts: baseOfferAnalysis.financingCosts,
    sellingCosts: baseOfferAnalysis.sellingCosts,
    totalProjectCost: baseOfferAnalysis.totalProjectCost,
    breakEvenSalePrice: baseOfferAnalysis.breakEvenSalePrice,
    maxOffer65,
    maxOffer70,
    maxOffer75,
    arvRange: { low: compArv.lowArv ?? rawArv * 0.95, high: compArv.highArv ?? rawArv * 1.05 },
    calculatedArv: rawArv,
    arvConfidenceLevel,
    compAnalysis: { comps: weightedCompDetails(deal, comps) },
  };
}

function buildRiskFlags(
  deal: DealInput,
  settings: UnderwritingSettings,
  market: MarketMetricInput,
  rehabEstimate: number,
  maxOffer: number,
  offer: OfferAnalysis,
  compArv: CompArvSummary,
  liquidityAdjustment: LiquidityAdjustedArv,
): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const arv = deal.estimatedArv ?? 0;
  if (!deal.estimatedArv && !arv) flags.push({ severity: "high", message: "Missing independently supplied ARV" });
  if (!compArv.calculatedArv) flags.push({ severity: "high", message: "No comp-based ARV available" });
  if (!deal.squareFootage || deal.squareFootage <= 0) flags.push({ severity: "medium", message: "Missing square footage" });
  if (offer.projectedNetProfit < settings.minimumProfit) flags.push({ severity: "high", message: `Projected profit below ${settings.minimumProfit.toLocaleString()}` });
  if (offer.roi < settings.targetRoiPercent) flags.push({ severity: "high", message: `ROI below ${settings.targetRoiPercent}% target` });
  if (arv > 0 && rehabEstimate > arv * 0.25) flags.push({ severity: "medium", message: "Rehab cost above 25% of ARV" });
  if (deal.askingPrice > maxOffer) flags.push({ severity: "medium", message: "Asking price above base ARV rule max offer" });
  if (deal.holdingPeriodMonths > settings.defaultHoldingMonths + 2) flags.push({ severity: "medium", message: "Holding period exceeds target timeline" });
  if (arv > 0 && arv < deal.askingPrice * 1.15) flags.push({ severity: "high", message: "ARV less than 115% of asking price" });
  if (market && market.averageDaysOnMarket > 75) flags.push({ severity: "medium", message: "Market liquidity risk: elevated days on market" });
  if (market && market.priceTrendPercent < -2) flags.push({ severity: "high", message: "Market trend risk: declining prices" });
  if (liquidityAdjustment.liquidityAdjustmentPercent >= 8) flags.push({ severity: "high", message: "Liquidity adjustment is 8% or higher" });
  return flags;
}

function calculateConfidenceScore(deal: DealInput, compArv: CompArvSummary, market: MarketMetricInput) {
  const dataFields = [deal.squareFootage, deal.beds, deal.baths, deal.yearBuilt, deal.estimatedArv, deal.postalCode].filter(Boolean).length;
  const dataScore = dataFields / 6 * 35;
  const compScore = compArv.confidence * 0.45;
  const marketScore = market ? 20 : 0;
  const compCountPenalty = compArv.compCount < 3 ? 18 : 0;
  return Math.round(clamp(dataScore + compScore + marketScore - compCountPenalty));
}

function calculateRiskScore(flags: RiskFlag[], market: MarketMetricInput, liquidityAdjustment: LiquidityAdjustedArv) {
  const flagScore = flags.reduce((sum, flag) => sum + (flag.severity === "high" ? 18 : flag.severity === "medium" ? 10 : 4), 0);
  const marketScore = market ? clamp((market.averageDaysOnMarket - 30) / 60 * 20, 0, 20) + clamp(-market.priceTrendPercent * 3, 0, 15) : 8;
  const liquidityRisk = liquidityAdjustment.liquidityAdjustmentPercent >= 8 ? 18 : liquidityAdjustment.liquidityAdjustmentPercent >= 5 ? 12 : 0;
  return Math.round(clamp(flagScore + marketScore + liquidityRisk));
}

function calculateDealScore(
  deal: DealInput,
  settings: UnderwritingSettings,
  market: MarketMetricInput,
  offer: OfferAnalysis,
  riskScore: number,
  confidenceScore: number,
  maxOffer: number,
) {
  const arv = offer.totalProjectCost + offer.projectedNetProfit;
  // Profit margin score: rewards profit against adjusted ARV, with full credit at 20% margin.
  const profitScore = arv > 0 ? clamp((offer.projectedNetProfit / arv) / 0.2 * 30, 0, 30) : 0;
  // ROI score: full credit at twice the configured target ROI.
  const roiScore = clamp((offer.roi / (settings.targetRoiPercent * 2)) * 20, 0, 20);
  // Acquisition score: rewards asking price below the confidence-adjusted max offer without a baseline cushion.
  const acquisitionScore = maxOffer > 0 ? clamp((maxOffer - deal.askingPrice) / maxOffer * 20, 0, 15) : 0;
  const marketScore = market ? clamp(15 - Math.max(market.averageDaysOnMarket - 45, 0) / 4 + market.priceTrendPercent, 0, 15) : 8;
  const riskPenalty = riskScore * 0.3;
  return Math.round(clamp(profitScore + roiScore + acquisitionScore + marketScore - riskPenalty));
}

export type LeadInput = {
  listPrice: number;
  estimatedArv: number;
  estimatedEquity: number;
  daysOnMarket: number;
  distressSignals: string;
  riskFlags: string;
  market?: MarketMetricInput;
};

export function scoreLeadOpportunity(lead: LeadInput) {
  const marginPotential = lead.estimatedArv > 0 ? clamp(((lead.estimatedArv - lead.listPrice) / lead.estimatedArv) / 0.35 * 45, 0, 45) : 0;
  const demandLiquidity = lead.market ? clamp(25 - Math.max(lead.market.averageDaysOnMarket - 30, 0) / 3 + lead.market.priceTrendPercent, 0, 25) : 14;
  const signalCount = lead.distressSignals.split(",").map((signal) => signal.trim()).filter(Boolean).length;
  const distressScore = clamp(signalCount * 7 + lead.estimatedEquity / Math.max(lead.estimatedArv, 1) * 15, 0, 20);
  const riskCount = lead.riskFlags.split(",").map((flag) => flag.trim()).filter(Boolean).length;
  const riskPenalty = clamp(riskCount * 8 + (lead.daysOnMarket > 90 ? 8 : 0), 0, 25);
  return Math.round(clamp(marginPotential + demandLiquidity + distressScore + 10 - riskPenalty));
}

// Backward-compatible alias for existing pages while they move to underwriting terminology.
export const analyzeDeal = underwriteDeal;
