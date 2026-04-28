import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
});

async function main() {
  await prisma.deal.deleteMany();

  await prisma.deal.createMany({
    data: [
      {
        propertyAddress: "124 Maple Ridge Drive",
        city: "Atlanta",
        stateProvince: "GA",
        country: "USA",
        askingPrice: 215000,
        squareFootage: 1780,
        beds: 3,
        baths: 2,
        yearBuilt: 1984,
        estimatedArv: 365000,
        rehabLevel: "moderate",
        manualRehabEstimate: null,
        expectedHoldingPeriodMonths: 6,
        financingType: "hard_money",
        interestRate: 12,
        loanPoints: 2,
        downPaymentPercentage: 20,
        closingCostPercentage: 2,
        sellingCostPercentage: 6,
        contingencyPercentage: 10,
        notes: "Strong comp support within a half mile. Kitchen, baths, flooring, and exterior paint need updates.",
      },
      {
        propertyAddress: "88 Cedar Hollow Lane",
        city: "Phoenix",
        stateProvince: "AZ",
        country: "USA",
        askingPrice: 342000,
        squareFootage: 2100,
        beds: 4,
        baths: 2.5,
        yearBuilt: 1996,
        estimatedArv: 465000,
        rehabLevel: "cosmetic",
        manualRehabEstimate: 52000,
        expectedHoldingPeriodMonths: 5,
        financingType: "private_loan",
        interestRate: 10,
        loanPoints: 1,
        downPaymentPercentage: 15,
        closingCostPercentage: 2,
        sellingCostPercentage: 6,
        contingencyPercentage: 10,
        notes: "Mostly cosmetic scope with landscaping and minor pool repairs. Watch purchase price discipline.",
      },
      {
        propertyAddress: "451 King Street West",
        city: "Toronto",
        stateProvince: "ON",
        country: "Canada",
        askingPrice: 690000,
        squareFootage: 1450,
        beds: 3,
        baths: 2,
        yearBuilt: 1938,
        estimatedArv: 825000,
        rehabLevel: "heavy",
        manualRehabEstimate: null,
        expectedHoldingPeriodMonths: 9,
        financingType: "cash",
        interestRate: 0,
        loanPoints: 0,
        downPaymentPercentage: 100,
        closingCostPercentage: 2,
        sellingCostPercentage: 6,
        contingencyPercentage: 12,
        notes: "Older home with structural unknowns and longer permit risk. Review contractor bids before offering.",
      },
    ],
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
