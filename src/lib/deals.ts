import { Prisma } from "../../generated/prisma/client";
import { prisma } from "./prisma";

export const defaultUserEmail = "local@flipscope.app";

export const dealInclude = {
  property: true,
  comparableSales: {
    orderBy: { soldDate: "desc" },
  },
  user: {
    include: {
      settings: true,
    },
  },
} satisfies Prisma.DealInclude;

export type DealRecord = Prisma.DealGetPayload<{ include: typeof dealInclude }> & {
  marketMetric?: MarketMetricsRecord | null;
};
export type UserSettingsRecord = Prisma.UserSettingsGetPayload<object>;
export type MarketMetricsRecord = Prisma.MarketMetricsGetPayload<object>;
export type ComparableSaleRecord = Prisma.ComparableSaleGetPayload<object>;
export type LeadRecord = Prisma.LeadGetPayload<{ include: { property: true } }> & {
  market: MarketMetricsRecord | null;
};

export async function getDefaultUser() {
  return prisma.user.findUniqueOrThrow({
    where: { email: defaultUserEmail },
    include: { settings: true },
  });
}

export async function getDefaultUserId() {
  const user = await getDefaultUser();
  return user.id;
}

export async function getSettings() {
  const user = await getDefaultUser();

  if (!user.settings) {
    throw new Error("Default user settings are missing. Run the seed script.");
  }

  return user.settings;
}

export async function getDeals() {
  const deals = await prisma.deal.findMany({
    orderBy: { updatedAt: "desc" },
    include: dealInclude,
  });
  const markets = await prisma.marketMetrics.findMany();

  return deals.map((deal) => ({
    ...deal,
    marketMetric: markets.find((market) => market.postalCode === deal.property.postalCode) ?? null,
  }));
}

export async function getDeal(id: string) {
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: dealInclude,
  });
  const marketMetric = deal ? await getMarketForProperty(deal.property) : null;

  return deal ? { ...deal, marketMetric } : null;
}

export async function getMarketForProperty(property: DealRecord["property"]) {
  if (!property.postalCode) {
    return null;
  }

  return prisma.marketMetrics.findUnique({
    where: { postalCode: property.postalCode },
  });
}

export async function getDealBundle(id: string) {
  const [deal, settings] = await Promise.all([getDeal(id), getSettings()]);

  return { deal, settings, market: deal?.marketMetric ?? null };
}

export async function getLeads(): Promise<LeadRecord[]> {
  const leads = await prisma.lead.findMany({
    include: {
      property: true,
    },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
  });

  const markets = await prisma.marketMetrics.findMany();

  return leads.map((lead) => ({
    ...lead,
    market: markets.find((market) => market.postalCode === lead.property.postalCode) ?? null,
  }));
}
