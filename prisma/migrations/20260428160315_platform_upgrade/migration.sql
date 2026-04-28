-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "rehabLightPerSqft" REAL NOT NULL DEFAULT 20,
    "rehabMediumPerSqft" REAL NOT NULL DEFAULT 40,
    "rehabHeavyPerSqft" REAL NOT NULL DEFAULT 65,
    "rehabGutPerSqft" REAL NOT NULL DEFAULT 90,
    "targetRoiPercent" REAL NOT NULL DEFAULT 15,
    "minimumProfit" REAL NOT NULL DEFAULT 25000,
    "arvRulePercentages" TEXT NOT NULL DEFAULT '65,70,75',
    "defaultHoldingMonths" INTEGER NOT NULL DEFAULT 6,
    "monthlyHoldingCost" REAL NOT NULL DEFAULT 750,
    "hardMoneyInterestRate" REAL NOT NULL DEFAULT 12,
    "hardMoneyPoints" REAL NOT NULL DEFAULT 2,
    "privateLoanInterestRate" REAL NOT NULL DEFAULT 10,
    "privateLoanPoints" REAL NOT NULL DEFAULT 1,
    "defaultDownPaymentPercent" REAL NOT NULL DEFAULT 20,
    "defaultClosingCostPercent" REAL NOT NULL DEFAULT 2,
    "defaultSellingCostPercent" REAL NOT NULL DEFAULT 6,
    "defaultContingencyPercent" REAL NOT NULL DEFAULT 10,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Property" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "stateProvince" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "squareFootage" INTEGER,
    "beds" INTEGER,
    "baths" REAL,
    "yearBuilt" INTEGER,
    "propertyType" TEXT NOT NULL DEFAULT 'single_family',
    "condition" TEXT,
    "estimatedValue" REAL,
    "latitude" REAL,
    "longitude" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Property_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Property_postalCode_fkey" FOREIGN KEY ("postalCode") REFERENCES "MarketMetrics" ("postalCode") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Deal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "title" TEXT,
    "pipelineStage" TEXT NOT NULL DEFAULT 'new',
    "askingPrice" REAL NOT NULL,
    "estimatedArv" REAL,
    "rehabLevel" TEXT NOT NULL,
    "manualRehabEstimate" REAL,
    "expectedHoldingPeriodMonths" INTEGER NOT NULL DEFAULT 6,
    "financingType" TEXT NOT NULL,
    "interestRate" REAL NOT NULL,
    "loanPoints" REAL NOT NULL,
    "downPaymentPercentage" REAL NOT NULL,
    "closingCostPercentage" REAL NOT NULL DEFAULT 2,
    "sellingCostPercentage" REAL NOT NULL DEFAULT 6,
    "contingencyPercentage" REAL NOT NULL DEFAULT 10,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Deal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Deal_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ComparableSale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "soldPrice" REAL NOT NULL,
    "soldDate" DATETIME NOT NULL,
    "squareFootage" INTEGER,
    "beds" INTEGER,
    "baths" REAL,
    "distanceMiles" REAL NOT NULL,
    "adjustments" REAL NOT NULL DEFAULT 0,
    "adjustedValue" REAL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ComparableSale_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ComparableSale_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "askingPrice" REAL,
    "estimatedEquity" REAL,
    "estimatedArv" REAL,
    "daysOnMarket" INTEGER,
    "distressSignals" TEXT NOT NULL,
    "riskFlags" TEXT NOT NULL,
    "opportunityScore" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lead_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MarketMetrics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "postalCode" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "stateProvince" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'USA',
    "medianPricePerSqft" REAL NOT NULL,
    "averageDaysOnMarket" INTEGER NOT NULL,
    "priceTrendPercent" REAL NOT NULL,
    "averageRent" REAL NOT NULL,
    "liquidityScore" REAL NOT NULL,
    "riskLevel" TEXT NOT NULL,
    "updatedForMonth" TEXT NOT NULL DEFAULT '2026-04',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MarketMetrics_postalCode_key" ON "MarketMetrics"("postalCode");
