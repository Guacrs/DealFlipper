import {
  clamp,
  fallbackSettings,
  underwriteDeal,
  type DealInput,
  type MarketMetricInput,
  type UnderwritingSettings,
  type UnderwritingSummary,
} from "@/lib/analysis";
import type { ArvEstimate } from "@/lib/arvProviders/types";

export type LeadSource = "MLS" | "foreclosure" | "off-market" | "auction" | "tax_lien" | string;

/** How listing ARV was chosen when combining AVM vs description heuristic (deal-finder / ingestion). */
export type ArvMergeDecision = "provider" | "heuristic" | "mock_max" | "conservative_min";

export type PriceHistoryEvent = {
  date: Date | string;
  price: number;
};

export type LeadInput = {
  source: LeadSource;
  listingUrl?: string | null;
  priceHistory?: PriceHistoryEvent[];
  askingPrice: number | null;
  estimatedArv: number | null;
  estimatedEquity: number | null;
  daysOnMarket: number | null;
  distressSignals: string[] | string;
  riskFlags: string | null;
  marketDemandScore?: number | null;
  market?: {
    liquidityScore: number;
    averageDaysOnMarket?: number;
    priceTrendPercent?: number;
  } | null;
  property?: {
    address: string;
    city: string;
    stateProvince: string;
    postalCode?: string | null;
    country: string;
    squareFootage?: number | null;
    beds?: number | null;
    baths?: number | null;
    yearBuilt?: number | null;
  };
  /** Set when normalizing from listing + ArvEstimate; used for UI/debug and deal notes. */
  arvMergeDecision?: ArvMergeDecision;
};

export type LeadScore = {
  opportunityScore: number;
  arvGapScore: number;
  arvGapPercent: number;
  domScore: number;
  priceDropScore: number;
  priceDropPercent: number;
  distressScore: number;
  liquidityScore: number;
  liquidityRiskPenalty: number;
};

export type LeadFilters = {
  minProfit?: number;
  minArvGapPercent?: number;
  maxDom?: number;
  distressOnly?: boolean;
};

export type RankedLeadOpportunity<TLead extends LeadInput = LeadInput> = {
  lead: TLead;
  score: LeadScore;
  leadScore: LeadScore;
  underwriting: UnderwritingSummary;
  rankScore: number;
  rankingScore: number;
  /** Set in deal-finder pipeline when listing passes strict “worth acting on” gates. */
  isActionable?: boolean;
};

function normalizeSignals(signals: string[] | string | null | undefined) {
  if (Array.isArray(signals)) {
    return signals.map((signal) => signal.trim()).filter(Boolean);
  }

  if (!signals) {
    return [];
  }

  try {
    const parsed = JSON.parse(signals) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map((signal) => String(signal).trim()).filter(Boolean);
    }
  } catch {
    // Fall back to comma-separated parsing for human-entered seed/mock data.
  }

  return signals.split(",").map((signal) => signal.trim()).filter(Boolean);
}

function priceDropPercent(lead: LeadInput) {
  const currentPrice = lead.askingPrice ?? 0;
  const history = lead.priceHistory?.filter((entry) => entry.price > 0) ?? [];
  const previousHigh = history.reduce((max, entry) => Math.max(max, entry.price), currentPrice);

  if (currentPrice <= 0 || previousHigh <= currentPrice) {
    return 0;
  }

  return ((previousHigh - currentPrice) / previousHigh) * 100;
}

export function scoreLead(lead: LeadInput): LeadScore {
  const arv = lead.estimatedArv ?? 0;
  const price = lead.askingPrice ?? arv;
  const signals = normalizeSignals(lead.distressSignals);
  const riskCount = normalizeSignals(lead.riskFlags).length;
  const signalsLower = signals.map((s) => s.toLowerCase());

  // ARV gap is the primary lead quality signal; full credit requires a 35%+ discount to ARV.
  const arvGapPercent = arv > 0 ? ((arv - price) / arv) * 100 : 0;
  const arvGapRatio = arv > 0 ? (arv - price) / arv : 0;
  const baseArvGapScore = clamp((arvGapPercent / 35) * 45, 0, 45);
  // Primary margin signal: thin discount vs. strong discount (ratio-based, not only component score).
  const arvGapPenalty = arvGapRatio < 0.15 ? 20 : arvGapPercent < 15 ? 12 : 0;
  const arvGapBoost = arvGapRatio > 0.3 ? 25 : arvGapPercent > 30 ? 8 : 0;
  const arvGapScore = clamp(baseArvGapScore - arvGapPenalty + arvGapBoost, 0, 45);

  // DOM score rewards enough market exposure to create seller motivation, but penalizes stale inventory.
  const dom = lead.daysOnMarket ?? 0;
  let domScore = dom <= 0 ? 4 : dom <= 30 ? 8 : dom <= 90 ? 12 : dom <= 150 ? 6 : 2;
  // Long DOM often indicates seller fatigue and negotiation room (finder signal).
  if (dom > 120) domScore += 15;
  else if (dom > 60) domScore += 10;
  domScore = Math.round(clamp(domScore, 0, 30));

  // Price-drop score captures motivated-seller repricing momentum.
  const dropPercent = priceDropPercent(lead);
  const priceDropScore = clamp((dropPercent / 15) * 12, 0, 12);

  // Distress score rewards verifiable motivation signals, capped to avoid over-weighting noisy lists.
  const distressScore = clamp(signals.length * 4, 0, 16);

  // Killer signals: foreclosure, estate, and explicit repricing language should dominate weak leads.
  let killerDistressBoost = 0;
  if (signalsLower.some((s) => s.includes("foreclosure"))) killerDistressBoost += 20;
  if (signalsLower.some((s) => s.includes("estate"))) killerDistressBoost += 15;
  if (signalsLower.some((s) => s.includes("price reduced") || s.includes("price cut"))) killerDistressBoost += 12;

  // Liquidity protects against leads that look cheap because exit demand is weak.
  const marketLiquidity = clamp(lead.marketDemandScore ?? lead.market?.liquidityScore ?? 60, 0, 100);
  const liquidityScore = marketLiquidity * 0.15;
  const marketDom = lead.market?.averageDaysOnMarket ?? 45;
  const trend = lead.market?.priceTrendPercent ?? 0;
  const liquidityRiskPenalty = clamp(Math.max(marketDom - 75, 0) / 5 + Math.max(-trend, 0) * 2 + riskCount * 3, 0, 20);

  let opportunityScore = Math.round(
    clamp(arvGapScore + domScore + priceDropScore + distressScore + liquidityScore + killerDistressBoost - liquidityRiskPenalty, 0, 100),
  );

  // “Too clean” listings: no distress language usually means retail-quality ask, not a misprice.
  if (signals.length === 0) {
    opportunityScore = Math.round(clamp(opportunityScore - 10, 0, 100));
  }

  return {
    opportunityScore,
    arvGapScore: Math.round(arvGapScore),
    arvGapPercent: Number(arvGapPercent.toFixed(1)),
    domScore: Math.round(domScore),
    priceDropScore: Math.round(priceDropScore),
    priceDropPercent: Number(dropPercent.toFixed(1)),
    distressScore: Math.round(distressScore + killerDistressBoost),
    liquidityScore: Math.round(liquidityScore),
    liquidityRiskPenalty: Math.round(liquidityRiskPenalty),
  };
}

/** (estimatedArv - listPrice) / estimatedArv when both are valid; else 0. */
export function leadArvGapRatio(lead: LeadInput): number {
  const arv = lead.estimatedArv ?? 0;
  const price = lead.askingPrice ?? 0;
  if (arv <= 0 || price < 0) return 0;
  return (arv - price) / arv;
}

/**
 * Deal-finder only: weight opportunity score by ARV provider confidence, source trust, and missing AVM.
 */
export function applyFinderListingScoreAdjustments(
  baseOpportunityScore: number,
  arvEstimate: ArvEstimate | null | undefined,
): number {
  let score = baseOpportunityScore;

  if (!arvEstimate?.estimatedArv || arvEstimate.estimatedArv <= 0) {
    score *= 0.6;
  }

  const src = (arvEstimate?.source ?? "").toLowerCase();
  const isTrustedArvSource = src === "rentcast" || src === "attom";
  // Low confidence only downgrades when we claim an external AVM; mock heuristics already encode uncertainty.
  if (isTrustedArvSource && arvEstimate && arvEstimate.confidence < 50) {
    score *= 0.8;
  }

  const arvSourceWeight = isTrustedArvSource ? 1 : 0.8;
  score *= arvSourceWeight;

  return Math.round(clamp(score, 0, 100));
}

export function leadToDealInput(lead: LeadInput, settings: UnderwritingSettings = fallbackSettings): DealInput {
  const property = lead.property;
  const normalizedSqft = property?.squareFootage && property.squareFootage > 0 ? property.squareFootage : 1500;
  const normalizedArv = lead.estimatedArv && lead.estimatedArv > 0
    ? lead.estimatedArv
    : (lead.askingPrice && lead.askingPrice > 0 ? lead.askingPrice * 1.2 : null);

  return {
    propertyAddress: property?.address ?? "Unknown lead",
    city: property?.city ?? "",
    region: property?.stateProvince ?? "",
    postalCode: property?.postalCode ?? null,
    country: property?.country ?? "USA",
    askingPrice: lead.askingPrice ?? 0,
    squareFootage: normalizedSqft,
    beds: property?.beds ?? null,
    baths: property?.baths ?? null,
    yearBuilt: property?.yearBuilt ?? null,
    estimatedArv: normalizedArv,
    rehabLevel: "medium",
    manualRehabEstimate: null,
    holdingPeriodMonths: settings.defaultHoldingMonths,
    financingType: "hard_money",
    interestRate: settings.hardMoneyInterestRate,
    loanPoints: settings.hardMoneyPoints,
    downPaymentPercent: settings.defaultDownPaymentPercent,
    closingCostPercent: settings.defaultClosingCostPercent,
    sellingCostPercent: settings.defaultSellingCostPercent,
    contingencyPercent: settings.defaultContingencyPercent,
    notes: normalizeSignals(lead.distressSignals).join(", "),
  };
}

export function analyzeLeadToDeal(
  lead: LeadInput,
  settings: UnderwritingSettings = fallbackSettings,
  market: MarketMetricInput = null,
): RankedLeadOpportunity {
  const underwriting = underwriteDeal(leadToDealInput(lead, settings), settings, [], market, "conservative");
  const score = scoreLead(lead);

  return {
    lead,
    score,
    leadScore: score,
    underwriting,
    rankScore: rankOpportunityScore(score, underwriting),
    rankingScore: rankOpportunityScore(score, underwriting),
  };
}

export function leadPassesFilters(opportunity: RankedLeadOpportunity, filters: LeadFilters = {}) {
  const { lead, score, underwriting } = opportunity;
  const signals = normalizeSignals(lead.distressSignals);

  if (filters.minProfit !== undefined && underwriting.projectedNetProfit < filters.minProfit) return false;
  if (filters.minArvGapPercent !== undefined && score.arvGapPercent < filters.minArvGapPercent) return false;
  if (filters.maxDom !== undefined && (lead.daysOnMarket ?? 0) > filters.maxDom) return false;
  if (filters.distressOnly && signals.length === 0) return false;

  return true;
}

export function rankOpportunityScore(score: LeadScore, underwriting: UnderwritingSummary) {
  // Ranking formula: source opportunity + conservative underwriting quality - fragility penalty.
  return Math.round(clamp(score.opportunityScore * 0.45 + underwriting.dealScore * 0.45 - underwriting.fragilityScore * 0.25, 0, 100));
}

export function rankLeads<TLead extends LeadInput>(
  leads: TLead[],
  settings: UnderwritingSettings = fallbackSettings,
  filters: LeadFilters = {},
): Array<RankedLeadOpportunity<TLead>> {
  return leads
    .map((lead) => {
      const underwriting = underwriteDeal(leadToDealInput(lead, settings), settings, [], lead.market as MarketMetricInput, "conservative");
      const score = scoreLead(lead);

      return {
        lead,
        score,
        leadScore: score,
        underwriting,
        rankScore: rankOpportunityScore(score, underwriting),
        rankingScore: rankOpportunityScore(score, underwriting),
      };
    })
    .filter((opportunity) => leadPassesFilters(opportunity, filters))
    .sort((a, b) => b.rankingScore - a.rankingScore);
}

export const rankLeadOpportunities = rankLeads;
