import type { DealRecord } from "@/lib/deals";
import {
  defaultAssumptions,
  type DealInput,
  type FinancingType,
  type RehabLevel,
} from "@/lib/analysis";

export const rehabLevelLabels: Record<RehabLevel, string> = {
  cosmetic: "Cosmetic",
  moderate: "Moderate",
  heavy: "Heavy",
  gut_job: "Gut job",
};

export const financingTypeLabels: Record<FinancingType, string> = {
  cash: "Cash",
  hard_money: "Hard money",
  private_loan: "Private loan",
};

export function dealToAnalysisInput(deal: DealRecord): DealInput {
  return {
    propertyAddress: deal.propertyAddress,
    city: deal.city,
    region: deal.stateProvince,
    country: deal.country,
    askingPrice: deal.askingPrice,
    squareFootage: deal.squareFootage,
    beds: deal.beds,
    baths: deal.baths,
    yearBuilt: deal.yearBuilt,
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

export function defaultDealInput(): DealInput {
  return {
    propertyAddress: "",
    city: "",
    region: "",
    country: "USA",
    askingPrice: 0,
    squareFootage: null,
    beds: null,
    baths: null,
    yearBuilt: null,
    estimatedArv: null,
    rehabLevel: "moderate",
    manualRehabEstimate: null,
    holdingPeriodMonths: defaultAssumptions.holdingPeriodMonths,
    financingType: "hard_money",
    interestRate: defaultAssumptions.hardMoneyInterestRate,
    loanPoints: defaultAssumptions.hardMoneyPoints,
    downPaymentPercent: 20,
    closingCostPercent: defaultAssumptions.closingCostPercent,
    sellingCostPercent: defaultAssumptions.sellingCostPercent,
    contingencyPercent: defaultAssumptions.contingencyPercent,
    notes: "",
  };
}
