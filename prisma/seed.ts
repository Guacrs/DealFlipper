import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
});

async function seedDeal(input: {
  userId: string;
  address: string;
  city: string;
  stateProvince: string;
  country: string;
  postalCode: string;
  askingPrice: number;
  squareFootage: number;
  beds: number;
  baths: number;
  yearBuilt: number;
  estimatedArv: number;
  rehabLevel: string;
  manualRehabEstimate?: number | null;
  holdingMonths: number;
  financingType: string;
  interestRate: number;
  loanPoints: number;
  downPaymentPercentage: number;
  pipelineStage: string;
  notes: string;
  comps: Array<{
    address: string;
    soldPrice: number;
    soldDate: Date;
    squareFootage: number;
    beds: number;
    baths: number;
    distanceMiles: number;
    adjustments: number;
  }>;
}) {
  const property = await prisma.property.create({
    data: {
      userId: input.userId,
      address: input.address,
      city: input.city,
      stateProvince: input.stateProvince,
      country: input.country,
      postalCode: input.postalCode,
      squareFootage: input.squareFootage,
      beds: input.beds,
      baths: input.baths,
      yearBuilt: input.yearBuilt,
      propertyType: "single_family",
    },
  });

  const deal = await prisma.deal.create({
    data: {
      userId: input.userId,
      propertyId: property.id,
      title: input.address,
      pipelineStage: input.pipelineStage,
      askingPrice: input.askingPrice,
      estimatedArv: input.estimatedArv,
      rehabLevel: input.rehabLevel,
      manualRehabEstimate: input.manualRehabEstimate ?? null,
      expectedHoldingPeriodMonths: input.holdingMonths,
      financingType: input.financingType,
      interestRate: input.interestRate,
      loanPoints: input.loanPoints,
      downPaymentPercentage: input.downPaymentPercentage,
      notes: input.notes,
    },
  });

  await prisma.comparableSale.createMany({
    data: input.comps.map((comp) => ({
      userId: input.userId,
      dealId: deal.id,
      address: comp.address,
      soldPrice: comp.soldPrice,
      soldDate: comp.soldDate,
      squareFootage: comp.squareFootage,
      beds: comp.beds,
      baths: comp.baths,
      distanceMiles: comp.distanceMiles,
      adjustments: comp.adjustments,
      adjustedValue: comp.soldPrice + comp.adjustments,
    })),
  });
}

async function seedLead(input: {
  userId: string;
  source: string;
  address: string;
  city: string;
  stateProvince: string;
  country: string;
  postalCode: string;
  askingPrice: number;
  estimatedArv: number;
  estimatedEquity: number;
  daysOnMarket: number;
  distressSignals: string;
  riskFlags: string;
}) {
  const property = await prisma.property.create({
    data: {
      userId: input.userId,
      address: input.address,
      city: input.city,
      stateProvince: input.stateProvince,
      country: input.country,
      postalCode: input.postalCode,
    },
  });

  await prisma.lead.create({
    data: {
      userId: input.userId,
      propertyId: property.id,
      source: input.source,
      askingPrice: input.askingPrice,
      estimatedArv: input.estimatedArv,
      estimatedEquity: input.estimatedEquity,
      daysOnMarket: input.daysOnMarket,
      distressSignals: input.distressSignals,
      riskFlags: input.riskFlags,
    },
  });
}

async function main() {
  await prisma.comparableSale.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.property.deleteMany();
  await prisma.marketMetrics.deleteMany();
  await prisma.userSettings.deleteMany();
  await prisma.user.deleteMany();

  const user = await prisma.user.create({
    data: {
      email: "local@flipscope.app",
      name: "Local Investor",
      settings: {
        create: {
          rehabLightPerSqft: 20,
          rehabMediumPerSqft: 40,
          rehabHeavyPerSqft: 65,
          rehabGutPerSqft: 90,
          targetRoiPercent: 15,
          minimumProfit: 25000,
          arvRulePercentages: "65,70,75",
          defaultHoldingMonths: 6,
          monthlyHoldingCost: 750,
          hardMoneyInterestRate: 12,
          hardMoneyPoints: 2,
          privateLoanInterestRate: 10,
          privateLoanPoints: 1,
          defaultDownPaymentPercent: 20,
          defaultClosingCostPercent: 2,
          defaultSellingCostPercent: 6,
          defaultContingencyPercent: 10,
        },
      },
    },
  });

  await prisma.marketMetrics.createMany({
    data: [
      { postalCode: "30318", city: "Atlanta", stateProvince: "GA", medianPricePerSqft: 214, averageDaysOnMarket: 24, priceTrendPercent: 4.2, averageRent: 2850, liquidityScore: 82, riskLevel: "low", updatedForMonth: "2026-04" },
      { postalCode: "85018", city: "Phoenix", stateProvince: "AZ", medianPricePerSqft: 255, averageDaysOnMarket: 43, priceTrendPercent: 1.1, averageRent: 3150, liquidityScore: 68, riskLevel: "medium", updatedForMonth: "2026-04" },
      { postalCode: "M5V", city: "Toronto", stateProvince: "ON", medianPricePerSqft: 710, averageDaysOnMarket: 51, priceTrendPercent: -1.8, averageRent: 4200, liquidityScore: 58, riskLevel: "high", updatedForMonth: "2026-04" },
    ],
  });

  await seedDeal({
    userId: user.id,
    address: "124 Maple Ridge Drive",
    city: "Atlanta",
    stateProvince: "GA",
    country: "USA",
    postalCode: "30318",
    askingPrice: 215000,
    squareFootage: 1780,
    beds: 3,
    baths: 2,
    yearBuilt: 1984,
    estimatedArv: 365000,
    rehabLevel: "medium",
    holdingMonths: 6,
    financingType: "hard_money",
    interestRate: 12,
    loanPoints: 2,
    downPaymentPercentage: 20,
    pipelineStage: "Analyzing",
    notes: "Strong comp support within a half mile. Kitchen, baths, flooring, and exterior paint need updates.",
    comps: [
      { address: "118 Maple Ridge Drive", soldPrice: 355000, soldDate: new Date("2026-02-12"), squareFootage: 1740, beds: 3, baths: 2, distanceMiles: 0.2, adjustments: 6000 },
      { address: "1416 Howell Mill Lane", soldPrice: 372000, soldDate: new Date("2026-01-21"), squareFootage: 1825, beds: 3, baths: 2.5, distanceMiles: 0.5, adjustments: -9000 },
      { address: "990 Chattahoochee Ave", soldPrice: 348000, soldDate: new Date("2025-12-08"), squareFootage: 1690, beds: 3, baths: 2, distanceMiles: 0.8, adjustments: 12000 },
    ],
  });

  await seedDeal({
    userId: user.id,
    address: "88 Cedar Hollow Lane",
    city: "Phoenix",
    stateProvince: "AZ",
    country: "USA",
    postalCode: "85018",
    askingPrice: 342000,
    squareFootage: 2100,
    beds: 4,
    baths: 2.5,
    yearBuilt: 1996,
    estimatedArv: 465000,
    rehabLevel: "light",
    manualRehabEstimate: 52000,
    holdingMonths: 5,
    financingType: "private_loan",
    interestRate: 10,
    loanPoints: 1,
    downPaymentPercentage: 15,
    pipelineStage: "Offer",
    notes: "Mostly cosmetic scope with landscaping and minor pool repairs. Watch purchase price discipline.",
    comps: [
      { address: "72 Cedar Hollow Lane", soldPrice: 458000, soldDate: new Date("2026-03-03"), squareFootage: 2050, beds: 4, baths: 2.5, distanceMiles: 0.1, adjustments: 9000 },
      { address: "4021 E Campbell Ave", soldPrice: 475000, soldDate: new Date("2025-11-19"), squareFootage: 2180, beds: 4, baths: 3, distanceMiles: 0.9, adjustments: -15000 },
    ],
  });

  await seedDeal({
    userId: user.id,
    address: "451 King Street West",
    city: "Toronto",
    stateProvince: "ON",
    country: "Canada",
    postalCode: "M5V",
    askingPrice: 690000,
    squareFootage: 1450,
    beds: 3,
    baths: 2,
    yearBuilt: 1938,
    estimatedArv: 825000,
    rehabLevel: "heavy",
    holdingMonths: 9,
    financingType: "cash",
    interestRate: 0,
    loanPoints: 0,
    downPaymentPercentage: 100,
    pipelineStage: "Lead",
    notes: "Older home with structural unknowns and longer permit risk. Review contractor bids before offering.",
    comps: [
      { address: "489 King Street West", soldPrice: 812000, soldDate: new Date("2025-10-11"), squareFootage: 1420, beds: 3, baths: 2, distanceMiles: 0.4, adjustments: 18000 },
      { address: "72 Portland Street", soldPrice: 845000, soldDate: new Date("2025-09-18"), squareFootage: 1510, beds: 3, baths: 2.5, distanceMiles: 0.7, adjustments: -22000 },
    ],
  });

  await seedLead({
    userId: user.id,
    source: "foreclosure",
    address: "312 Oakview Court",
    city: "Atlanta",
    stateProvince: "GA",
    country: "USA",
    postalCode: "30318",
    askingPrice: 185000,
    estimatedArv: 335000,
    estimatedEquity: 95000,
    daysOnMarket: 18,
    distressSignals: "pre-foreclosure, deferred maintenance, vacant",
    riskFlags: "occupancy unknown",
  });

  await seedLead({
    userId: user.id,
    source: "tax_lien",
    address: "604 W Monte Vista Road",
    city: "Phoenix",
    stateProvince: "AZ",
    country: "USA",
    postalCode: "85018",
    askingPrice: 298000,
    estimatedArv: 455000,
    estimatedEquity: 112000,
    daysOnMarket: 67,
    distressSignals: "tax delinquency, absentee owner",
    riskFlags: "title review needed",
  });

  await seedLead({
    userId: user.id,
    source: "auction",
    address: "39 Shaw Street",
    city: "Toronto",
    stateProvince: "ON",
    country: "Canada",
    postalCode: "M5V",
    askingPrice: 640000,
    estimatedArv: 810000,
    estimatedEquity: 70000,
    daysOnMarket: 9,
    distressSignals: "auction, estate sale",
    riskFlags: "inspection access limited, softening market",
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
