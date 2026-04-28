import type { DealRecord, MarketMetricsRecord, UserSettingsRecord } from "@/lib/deals";
import {
  fallbackSettings,
  type ComparableSaleInput,
  type DealInput,
  type FinancingType,
  type MarketMetricInput,
  type RehabLevel,
  type UnderwritingSettings,
} from "@/lib/analysis";

export const rehabLevelLabels: Record<RehabLevel, string> = {
  light: "Light",
  medium: "Medium",
  heavy: "Heavy",
  gut: "Gut",
};

export const financingTypeLabels: Record<FinancingType, string> = {
  cash: "Cash",
  hard_money: "Hard money",
  private_loan: "Private loan",
};

export function settingsToUnderwritingSettings(settings: UserSettingsRecord | null): UnderwritingSettings {
  if (!settings) {
    return fallbackSettings;
  }

  const rules = settings.arvRulePercentages
    .split(",")
    .map((value) => Number(value.trim()))
    .filter(Number.isFinite);

  return {
    rehabLightPerSqft: settings.rehabLightPerSqft,
    rehabMediumPerSqft: settings.rehabMediumPerSqft,
    rehabHeavyPerSqft: settings.rehabHeavyPerSqft,
    rehabGutPerSqft: settings.rehabGutPerSqft,
    targetRoiPercent: settings.targetRoiPercent,
    minimumProfit: settings.minimumProfit,
    arvRuleLowPercent: rules[0] ?? fallbackSettings.arvRuleLowPercent,
    arvRuleBasePercent: rules[1] ?? fallbackSettings.arvRuleBasePercent,
    arvRuleHighPercent: rules[2] ?? fallbackSettings.arvRuleHighPercent,
    defaultHoldingMonths: settings.defaultHoldingMonths,
    monthlyHoldingCost: settings.monthlyHoldingCost,
    defaultClosingCostPercent: settings.defaultClosingCostPercent,
    defaultSellingCostPercent: settings.defaultSellingCostPercent,
    defaultContingencyPercent: settings.defaultContingencyPercent,
    hardMoneyInterestRate: settings.hardMoneyInterestRate,
    hardMoneyPoints: settings.hardMoneyPoints,
    privateLoanInterestRate: settings.privateLoanInterestRate,
    privateLoanPoints: settings.privateLoanPoints,
    defaultDownPaymentPercent: settings.defaultDownPaymentPercent,
  };
}

export function dealToUnderwritingInput(deal: DealRecord): DealInput {
  return {
    id: deal.id,
    propertyAddress: deal.property.address,
    city: deal.property.city,
    region: deal.property.stateProvince,
    postalCode: deal.property.postalCode,
    country: deal.property.country,
    askingPrice: deal.askingPrice,
    squareFootage: deal.property.squareFootage,
    beds: deal.property.beds,
    baths: deal.property.baths,
    yearBuilt: deal.property.yearBuilt,
    estimatedArv: deal.estimatedArv,
    rehabLevel: deal.rehabLevel as RehabLevel,
    manualRehabEstimate: deal.manualRehabEstimate,
    holdingPeriodMonths: deal.expectedHoldingPeriodMonths,
    financingType: deal.financingType as FinancingType,
    interestRate: deal.interestRate,
    loanPoints: deal.loanPoints,
    downPaymentPercent: deal.downPaymentPercentage,
    closingCostPercent: deal.closingCostPercentage,
    sellingCostPercent: deal.sellingCostPercentage,
    contingencyPercent: deal.contingencyPercentage,
    notes: deal.notes,
  };
}

export const dealToAnalysisInput = dealToUnderwritingInput;

export function compsToUnderwritingInput(deal: DealRecord): ComparableSaleInput[] {
  return deal.comparableSales.map((comp) => ({
    soldPrice: comp.soldPrice,
    soldDate: comp.soldDate,
    squareFootage: comp.squareFootage,
    distanceMiles: comp.distanceMiles,
    adjustments: comp.adjustments,
    adjustedValue: comp.adjustedValue,
  }));
}

export const compsToAnalysisInput = compsToUnderwritingInput;

export function marketToUnderwritingInput(deal: DealRecord, market: MarketMetricsRecord | null = null): MarketMetricInput {
  if (!market) {
    return null;
  }

  return {
    medianPricePerSqft: market.medianPricePerSqft,
    averageDaysOnMarket: market.averageDaysOnMarket,
    priceTrendPercent: market.priceTrendPercent,
    averageRent: market.averageRent,
  };
}

export const marketToAnalysisInput = marketToUnderwritingInput;
export const settingsToAnalysisSettings = settingsToUnderwritingSettings;
