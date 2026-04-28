import { getRegionMultiplier } from "@/config/rehabMultipliers";

export type RehabLevel = "light" | "medium" | "heavy" | "gut";
export type FinancingType = "cash" | "hard_money" | "private_loan";
export type DealStage = "New" | "Analyzing" | "Offer" | "Closed" | "Passed";
export type Recommendation = "Offer" | "Review" | "Pass";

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
};

export type UnderwritingSummary = {
  rehabEstimate: number;
  baseRehabEstimate: number;
  regionMultiplier: number;
  arv: number;
  compArv: CompArvSummary;
  baseOfferAnalysis: OfferAnalysis;
  maxOffers: Record<string, number>;
  sensitivity: ScenarioResult[];
  rehabOverruns: ScenarioResult[];
  arvUncertainty: ScenarioResult[];
  dealScore: number;
  riskScore: number;
  confidenceScore: number;
  recommendation: Recommendation;
  riskFlags: RiskFlag[];
  summary: {
    stage: DealStage;
    projectedProfit: number;
    roi: number;
    maxOffer: number;
    confidence: number;
  };
  underwritingSummary: string;
  projectedNetProfit: number;
  roi: number;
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
  // Break-even formula: non-selling costs grossed up by sale-cost percentage.
  const nonSellingCosts = offerPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts;
  const breakEvenSalePrice = (deal.sellingCostPercent || settings.defaultSellingCostPercent) >= 100
    ? nonSellingCosts
    : nonSellingCosts / (1 - pct(deal.sellingCostPercent || settings.defaultSellingCostPercent));

  return { offerPrice, closingCosts, contingencyCosts, downPayment, financedAmount, holdingCosts, financingCosts, sellingCosts, totalProjectCost, projectedNetProfit, roi, breakEvenSalePrice };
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

function scenario(deal: DealInput, settings: UnderwritingSettings, label: string, arv: number, rehabEstimate: number): ScenarioResult {
  const result = analyzeOffer(deal, settings, deal.askingPrice, arv, rehabEstimate);
  return { label, arv, rehabEstimate, projectedNetProfit: result.projectedNetProfit, roi: result.roi };
}

export function underwriteDeal(
  deal: DealInput,
  settings: UnderwritingSettings = fallbackSettings,
  comps: ComparableSaleInput[] = [],
  market: MarketMetricInput = null,
): UnderwritingSummary {
  const compArv = calculateWeightedCompArv(deal, comps);
  const arv = compArv.calculatedArv ?? deal.estimatedArv ?? 0;
  const { rehabEstimate, baseRehabEstimate, regionMultiplier } = calculateRehabEstimate(deal, settings);
  const baseOfferAnalysis = analyzeOffer(deal, settings, deal.askingPrice, arv, rehabEstimate);
  const rulePercents = [settings.arvRuleLowPercent, settings.arvRuleBasePercent, settings.arvRuleHighPercent];
  const maxOffers = Object.fromEntries(rulePercents.map((rule) => [`${rule}% ARV`, solveMaxOffer(deal, settings, arv, rehabEstimate, rule)]));
  const riskFlags = buildRiskFlags(deal, settings, market, rehabEstimate, maxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0, baseOfferAnalysis);
  const confidenceScore = calculateConfidenceScore(deal, compArv, market);
  const riskScore = calculateRiskScore(riskFlags, market);
  const dealScore = calculateDealScore(deal, settings, market, baseOfferAnalysis, riskScore, confidenceScore, maxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0);
  const recommendation: Recommendation = dealScore >= 75 && riskScore < 55 ? "Offer" : dealScore >= 50 ? "Review" : "Pass";

  const maxOffer65 = maxOffers[`${settings.arvRuleLowPercent}% ARV`] ?? 0;
  const maxOffer70 = maxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0;
  const maxOffer75 = maxOffers[`${settings.arvRuleHighPercent}% ARV`] ?? 0;
  const arvConfidenceLevel = confidenceScore >= 75 ? "High" : confidenceScore >= 50 ? "Medium" : "Low";
  const underwritingSummary = `${recommendation}: projected profit is ${Math.round(baseOfferAnalysis.projectedNetProfit).toLocaleString()} with ${baseOfferAnalysis.roi.toFixed(1)}% ROI, ${riskScore}/100 risk, and ${confidenceScore}/100 confidence.`;

  return {
    rehabEstimate,
    baseRehabEstimate,
    regionMultiplier,
    arv,
    compArv,
    baseOfferAnalysis,
    maxOffers,
    sensitivity: [
      scenario(deal, settings, "Best case", arv * 1.05, rehabEstimate * 0.95),
      scenario(deal, settings, "Base case", arv, rehabEstimate),
      scenario(deal, settings, "Worst case", arv * 0.9, rehabEstimate * 1.2),
    ],
    rehabOverruns: [
      scenario(deal, settings, "+10% rehab", arv, rehabEstimate * 1.1),
      scenario(deal, settings, "+20% rehab", arv, rehabEstimate * 1.2),
    ],
    arvUncertainty: [
      scenario(deal, settings, "-5% ARV", arv * 0.95, rehabEstimate),
      scenario(deal, settings, "-10% ARV", arv * 0.9, rehabEstimate),
    ],
    dealScore,
    riskScore,
    confidenceScore,
    recommendation,
    riskFlags,
    summary: {
      stage: dealScore >= 75 ? "Offer" : riskScore > 70 ? "Passed" : "Analyzing",
      projectedProfit: baseOfferAnalysis.projectedNetProfit,
      roi: baseOfferAnalysis.roi,
      maxOffer: maxOffers[`${settings.arvRuleBasePercent}% ARV`] ?? 0,
      confidence: confidenceScore,
    },
    underwritingSummary,
    projectedNetProfit: baseOfferAnalysis.projectedNetProfit,
    roi: baseOfferAnalysis.roi,
    closingCosts: baseOfferAnalysis.closingCosts,
    holdingCosts: baseOfferAnalysis.holdingCosts,
    financingCosts: baseOfferAnalysis.financingCosts,
    sellingCosts: arv * pct(deal.sellingCostPercent || settings.defaultSellingCostPercent),
    totalProjectCost: baseOfferAnalysis.totalProjectCost,
    breakEvenSalePrice: baseOfferAnalysis.breakEvenSalePrice,
    maxOffer65,
    maxOffer70,
    maxOffer75,
    arvRange: { low: compArv.lowArv ?? arv * 0.95, high: compArv.highArv ?? arv * 1.05 },
    calculatedArv: arv,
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
): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const arv = deal.estimatedArv ?? 0;
  if (!deal.estimatedArv && !arv) flags.push({ severity: "high", message: "Missing independently supplied ARV" });
  if (!deal.squareFootage || deal.squareFootage <= 0) flags.push({ severity: "medium", message: "Missing square footage" });
  if (offer.projectedNetProfit < settings.minimumProfit) flags.push({ severity: "high", message: `Projected profit below ${settings.minimumProfit.toLocaleString()}` });
  if (offer.roi < settings.targetRoiPercent) flags.push({ severity: "high", message: `ROI below ${settings.targetRoiPercent}% target` });
  if (arv > 0 && rehabEstimate > arv * 0.25) flags.push({ severity: "medium", message: "Rehab cost above 25% of ARV" });
  if (deal.askingPrice > maxOffer) flags.push({ severity: "medium", message: "Asking price above base ARV rule max offer" });
  if (deal.holdingPeriodMonths > settings.defaultHoldingMonths + 2) flags.push({ severity: "medium", message: "Holding period exceeds target timeline" });
  if (arv > 0 && arv < deal.askingPrice * 1.15) flags.push({ severity: "high", message: "ARV less than 115% of asking price" });
  if (market && market.averageDaysOnMarket > 75) flags.push({ severity: "medium", message: "Market liquidity risk: elevated days on market" });
  if (market && market.priceTrendPercent < -2) flags.push({ severity: "high", message: "Market trend risk: declining prices" });
  return flags;
}

function calculateConfidenceScore(deal: DealInput, compArv: CompArvSummary, market: MarketMetricInput) {
  const dataFields = [deal.squareFootage, deal.beds, deal.baths, deal.yearBuilt, deal.estimatedArv, deal.postalCode].filter(Boolean).length;
  const dataScore = dataFields / 6 * 35;
  const compScore = compArv.confidence * 0.45;
  const marketScore = market ? 20 : 0;
  return Math.round(clamp(dataScore + compScore + marketScore));
}

function calculateRiskScore(flags: RiskFlag[], market: MarketMetricInput) {
  const flagScore = flags.reduce((sum, flag) => sum + (flag.severity === "high" ? 18 : flag.severity === "medium" ? 10 : 4), 0);
  const marketScore = market ? clamp((market.averageDaysOnMarket - 30) / 60 * 20, 0, 20) + clamp(-market.priceTrendPercent * 3, 0, 15) : 8;
  return Math.round(clamp(flagScore + marketScore));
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
  const arv = deal.estimatedArv ?? 0;
  // Profit margin score: rewards profit against ARV, with full credit at 20% margin.
  const profitScore = arv > 0 ? clamp((offer.projectedNetProfit / arv) / 0.2 * 30, 0, 30) : 0;
  // ROI score: full credit at twice the configured target ROI.
  const roiScore = clamp((offer.roi / (settings.targetRoiPercent * 2)) * 20, 0, 20);
  // Acquisition score: rewards asking price below dynamically solved max offer.
  const acquisitionScore = maxOffer > 0 ? clamp((maxOffer - deal.askingPrice) / maxOffer * 20 + 10, 0, 15) : 0;
  const marketScore = market ? clamp(15 - Math.max(market.averageDaysOnMarket - 45, 0) / 4 + market.priceTrendPercent, 0, 15) : 8;
  const confidenceScorePart = confidenceScore * 0.1;
  const riskPenalty = riskScore * 0.2;
  return Math.round(clamp(profitScore + roiScore + acquisitionScore + marketScore + confidenceScorePart - riskPenalty));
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
