import { Prisma } from "../../generated/prisma/client";
import { prisma } from "./prisma";

export const dealSelect = {
  id: true,
  propertyAddress: true,
  city: true,
  stateProvince: true,
  country: true,
  askingPrice: true,
  squareFootage: true,
  beds: true,
  baths: true,
  yearBuilt: true,
  estimatedArv: true,
  rehabLevel: true,
  manualRehabEstimate: true,
  expectedHoldingPeriodMonths: true,
  financingType: true,
  interestRate: true,
  loanPoints: true,
  downPaymentPercentage: true,
  closingCostPercentage: true,
  sellingCostPercentage: true,
  contingencyPercentage: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.DealSelect;

export type DealRecord = Prisma.DealGetPayload<{ select: typeof dealSelect }>;

export function getDeals() {
  return prisma.deal.findMany({
    orderBy: { updatedAt: "desc" },
    select: dealSelect,
  });
}

export function getDeal(id: string) {
  return prisma.deal.findUnique({
    where: { id },
    select: dealSelect,
  });
}
