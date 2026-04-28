import { getRegionMultiplier } from "@/config/rehabMultipliers";

export const rehabRates = {
  cosmetic: 20,
  moderate: 40,
  heavy: 65,
  gut_job: 90,
} as const;

export const defaultAssumptions = {
  closingCostPercent: 2,
  sellingCostPercent: 6,
  contingencyPercent: 10,
  holdingPeriodMonths: 6,
  hardMoneyInterestRate: 12,
  hardMoneyPoints: 2,
  privateLoanInterestRate: 10,
  privateLoanPoints: 1,
};

export type RehabLevel = keyof typeof rehabRates;
export type FinancingType = "cash" | "hard_money" | "private_loan";
export type DealStatus = "Offer" | "Review" | "Pass";

export type DealInput = {
  propertyAddress: string;
  city: string;
  region: string;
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

export type RiskFlag = {
  severity: "high" | "medium";
  message: string;
};

export type DealAnalysis = {
  rehabEstimate: number;
  baseRehabEstimate: number;
  regionMultiplier: number;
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
  maxOffer65: number;
  maxOffer70: number;
  maxOffer75: number;
  breakEvenSalePrice: number;
  dealScore: number;
  riskFlags: RiskFlag[];
  recommendation: DealStatus;
};

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
const pct = (value: number) => value / 100;

export function calculateRehabEstimate(deal: Pick<DealInput, "squareFootage" | "rehabLevel" | "manualRehabEstimate" | "region">) {
  if (deal.manualRehabEstimate && deal.manualRehabEstimate > 0) {
    return {
      rehabEstimate: deal.manualRehabEstimate,
      baseRehabEstimate: deal.manualRehabEstimate,
      regionMultiplier: getRegionMultiplier(deal.region),
    };
  }

  const squareFootage = deal.squareFootage ?? 0;
  const regionMultiplier = getRegionMultiplier(deal.region);
  // Rehab estimate formula: square footage multiplied by rehab-level cost per sqft and local labor/material multiplier.
  const baseRehabEstimate = squareFootage * rehabRates[deal.rehabLevel];

  return {
    rehabEstimate: baseRehabEstimate * regionMultiplier,
    baseRehabEstimate,
    regionMultiplier,
  };
}

export function analyzeDeal(deal: DealInput): DealAnalysis {
  const arv = deal.estimatedArv ?? 0;
  const { rehabEstimate, baseRehabEstimate, regionMultiplier } = calculateRehabEstimate(deal);

  // Closing costs formula: purchase price multiplied by buyer closing cost percentage.
  const closingCosts = deal.askingPrice * pct(deal.closingCostPercent);

  // Contingency formula: rehab estimate multiplied by contingency percentage to reserve for overruns.
  const contingencyCosts = rehabEstimate * pct(deal.contingencyPercent);

  // Selling costs formula: projected resale value multiplied by agent/transfer/seller cost percentage.
  const sellingCosts = arv * pct(deal.sellingCostPercent);

  // Down payment formula: purchase price multiplied by the investor cash-in percentage.
  const downPayment = deal.financingType === "cash" ? deal.askingPrice : deal.askingPrice * pct(deal.downPaymentPercent);

  // Financed amount formula: cash deals borrow nothing; financed deals borrow purchase price minus down payment.
  const financedAmount = deal.financingType === "cash" ? 0 : Math.max(deal.askingPrice - downPayment, 0);

  // Holding costs formula: monthly interest on borrowed principal multiplied by holding months.
  const holdingCosts = financedAmount * pct(deal.interestRate) * (deal.holdingPeriodMonths / 12);

  // Financing costs formula: upfront lender points multiplied by borrowed principal.
  const financingCosts = financedAmount * pct(deal.loanPoints);

  // Total project cost formula: acquisition, rehab, reserves, carrying finance, and sale transaction costs.
  const totalProjectCost = deal.askingPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts + sellingCosts;

  // Profit formula: expected resale value minus all project costs needed to complete and exit the flip.
  const projectedNetProfit = arv - totalProjectCost;

  // ROI formula: net profit divided by estimated cash invested, with financed principal excluded from cash basis.
  const cashInvested = deal.financingType === "cash"
    ? deal.askingPrice + rehabEstimate + contingencyCosts + closingCosts + sellingCosts
    : downPayment + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts + sellingCosts;
  const roi = cashInvested > 0 ? (projectedNetProfit / cashInvested) * 100 : 0;

  // Max allowable offer formula: ARV rule percentage minus rehab, contingency, selling, closing, and finance assumptions.
  const offerAdjustment = rehabEstimate + contingencyCosts + sellingCosts + closingCosts + holdingCosts + financingCosts;
  const maxOffer65 = arv * 0.65 - offerAdjustment;
  const maxOffer70 = arv * 0.70 - offerAdjustment;
  const maxOffer75 = arv * 0.75 - offerAdjustment;

  // Break-even formula: all non-selling costs divided by the remaining sale proceeds after selling cost percentage.
  const nonSellingCosts = deal.askingPrice + rehabEstimate + contingencyCosts + closingCosts + holdingCosts + financingCosts;
  const breakEvenSalePrice = deal.sellingCostPercent >= 100 ? nonSellingCosts : nonSellingCosts / (1 - pct(deal.sellingCostPercent));

  const riskFlags = buildRiskFlags(deal, rehabEstimate, maxOffer70, projectedNetProfit, roi);
  const dealScore = calculateDealScore({
    deal,
    rehabEstimate,
    projectedNetProfit,
    roi,
    maxOffer70,
    holdingCosts,
    financingCosts,
  });

  const recommendation: DealStatus = dealScore >= 75 && riskFlags.filter((flag) => flag.severity === "high").length === 0
    ? "Offer"
    : dealScore >= 50
      ? "Review"
      : "Pass";

  return {
    rehabEstimate,
    baseRehabEstimate,
    regionMultiplier,
    closingCosts,
    contingencyCosts,
    downPayment,
    financedAmount,
    holdingCosts,
    financingCosts,
    sellingCosts,
    totalProjectCost,
    projectedNetProfit,
    roi,
    maxOffer65,
    maxOffer70,
    maxOffer75,
    breakEvenSalePrice,
    dealScore,
    riskFlags,
    recommendation,
  };
}

function buildRiskFlags(deal: DealInput, rehabEstimate: number, maxOffer70: number, projectedNetProfit: number, roi: number): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const arv = deal.estimatedArv ?? 0;

  if (!deal.estimatedArv || deal.estimatedArv <= 0) flags.push({ severity: "high", message: "Missing ARV" });
  if (!deal.squareFootage || deal.squareFootage <= 0) flags.push({ severity: "medium", message: "Missing square footage" });
  if (projectedNetProfit < 25000) flags.push({ severity: "high", message: "Projected profit below $25,000" });
  if (roi < 15) flags.push({ severity: "high", message: "ROI below 15%" });
  if (arv > 0 && rehabEstimate > arv * 0.25) flags.push({ severity: "medium", message: "Rehab cost above 25% of ARV" });
  if (deal.askingPrice > maxOffer70) flags.push({ severity: "medium", message: "Asking price above 70% rule max offer" });
  if (deal.holdingPeriodMonths > 8) flags.push({ severity: "medium", message: "Holding period over 8 months" });
  if (arv > 0 && arv < deal.askingPrice * 1.15) flags.push({ severity: "high", message: "ARV less than 115% of asking price" });

  return flags;
}

function calculateDealScore(input: {
  deal: DealInput;
  rehabEstimate: number;
  projectedNetProfit: number;
  roi: number;
  maxOffer70: number;
  holdingCosts: number;
  financingCosts: number;
}) {
  const { deal, rehabEstimate, projectedNetProfit, roi, maxOffer70, holdingCosts, financingCosts } = input;
  const arv = deal.estimatedArv ?? 0;

  // Profit margin score: profit as a share of ARV, scaled to full credit at a 20% margin.
  const profitMarginScore = arv > 0 ? clamp((projectedNetProfit / arv) / 0.20 * 30, 0, 30) : 0;

  // ROI score: cash-on-cash ROI, scaled to full credit at 30% ROI.
  const roiScore = clamp((roi / 30) * 20, 0, 20);

  // Rehab risk score: lighter rehab receives more credit; high rehab-to-ARV ratios reduce the score.
  const rehabLevelPenalty = { cosmetic: 0, moderate: 3, heavy: 7, gut_job: 10 }[deal.rehabLevel];
  const rehabRatioPenalty = arv > 0 ? clamp((rehabEstimate / arv) * 20, 0, 10) : 8;
  const rehabRiskScore = clamp(15 - rehabLevelPenalty - rehabRatioPenalty, 0, 15);

  // ARV spread score: rewards stronger spread between ARV and asking price, with full credit at 40% spread.
  const arvSpreadScore = arv > 0 ? clamp(((arv - deal.askingPrice) / arv) / 0.40 * 15, 0, 15) : 0;

  // Holding cost risk score: carrying costs above 5% of ARV receive reduced credit.
  const holdingCostScore = arv > 0 ? clamp(10 - ((holdingCosts / arv) / 0.05) * 10, 0, 10) : 0;

  // Financing risk score: cash gets full credit; debt costs and high leverage reduce the score.
  const financingCostRatio = arv > 0 ? financingCosts / arv : 0.1;
  const leveragePenalty = deal.financingType === "cash" ? 0 : clamp((100 - deal.downPaymentPercent) / 100 * 4, 0, 4);
  const financingRiskScore = deal.financingType === "cash"
    ? 10
    : clamp(10 - leveragePenalty - financingCostRatio * 100, 0, 10);

  const rulePenalty = deal.askingPrice > maxOffer70 ? 6 : 0;
  return Math.round(clamp(profitMarginScore + roiScore + rehabRiskScore + arvSpreadScore + holdingCostScore + financingRiskScore - rulePenalty));
}
