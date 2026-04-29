"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDefaultUserId, getSettings } from "@/lib/deals";
import { fallbackSettings, type FinancingType, type RehabLevel } from "@/lib/analysis";
import { leadToDealInput } from "@/lib/leadScoring";
import type { ArvEstimate } from "@/lib/arvProviders/types";
import { buildLeadNotesFromListing, formatArvEstimateNotes, normalizeListingToLead } from "@/lib/normalizeListing";
import type { RawListing } from "@/lib/providers/types";
import { prisma } from "@/lib/prisma";

function numberValue(formData: FormData, key: string, fallback = 0) {
  const raw = formData.get(key);
  if (raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function optionalNumberValue(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (raw === null || raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringValue(formData: FormData, key: string, fallback = "") {
  const raw = formData.get(key);
  return typeof raw === "string" && raw.trim() ? raw.trim() : fallback;
}

async function upsertProperty(formData: FormData, existingPropertyId?: string) {
  const userId = await getDefaultUserId();
  const data = {
    userId,
    address: stringValue(formData, "address"),
    city: stringValue(formData, "city"),
    stateProvince: stringValue(formData, "stateProvince"),
    postalCode: stringValue(formData, "postalCode"),
    country: stringValue(formData, "country", "USA"),
    squareFootage: optionalNumberValue(formData, "squareFootage"),
    beds: optionalNumberValue(formData, "beds"),
    baths: optionalNumberValue(formData, "baths"),
    yearBuilt: optionalNumberValue(formData, "yearBuilt"),
  };

  if (existingPropertyId) {
    return prisma.property.update({ where: { id: existingPropertyId }, data });
  }

  return prisma.property.create({ data });
}

async function dealPayload(formData: FormData, propertyId: string) {
  const financingType = stringValue(formData, "financingType", "hard_money") as FinancingType;
  const settings = await getSettings();

  return {
    propertyId,
    title: stringValue(formData, "title", stringValue(formData, "address")),
    pipelineStage: stringValue(formData, "pipelineStage", stringValue(formData, "status", "Lead")),
    askingPrice: numberValue(formData, "askingPrice"),
    estimatedArv: optionalNumberValue(formData, "estimatedArv"),
    rehabLevel: stringValue(formData, "rehabLevel", "medium") as RehabLevel,
    manualRehabEstimate: optionalNumberValue(formData, "manualRehabEstimate"),
    expectedHoldingPeriodMonths: numberValue(formData, "expectedHoldingPeriodMonths", settings.defaultHoldingMonths ?? fallbackSettings.defaultHoldingMonths),
    financingType,
    interestRate: numberValue(
      formData,
      "interestRate",
      financingType === "hard_money" ? settings.hardMoneyInterestRate : settings.privateLoanInterestRate,
    ),
    loanPoints: numberValue(
      formData,
      "loanPoints",
      financingType === "hard_money" ? settings.hardMoneyPoints : settings.privateLoanPoints,
    ),
    downPaymentPercentage: numberValue(formData, "downPaymentPercentage", financingType === "cash" ? 100 : settings.defaultDownPaymentPercent),
    closingCostPercentage: numberValue(formData, "closingCostPercentage", settings.defaultClosingCostPercent),
    sellingCostPercentage: numberValue(formData, "sellingCostPercentage", settings.defaultSellingCostPercent),
    contingencyPercentage: numberValue(formData, "contingencyPercentage", settings.defaultContingencyPercent),
    notes: stringValue(formData, "notes") || null,
  };
}

export async function createDeal(formData: FormData) {
  const userId = await getDefaultUserId();
  const property = await upsertProperty(formData);
  const deal = await prisma.deal.create({
    data: {
      userId,
      ...(await dealPayload(formData, property.id)),
    },
  });

  revalidatePath("/");
  redirect(`/deals/${deal.id}`);
}

export async function updateDeal(id: string, formData: FormData) {
  const existing = await prisma.deal.findUnique({ where: { id }, select: { propertyId: true } });
  if (!existing) redirect("/");

  const property = await upsertProperty(formData, existing.propertyId);
  await prisma.deal.update({
    where: { id },
    data: await dealPayload(formData, property.id),
  });

  revalidatePath("/");
  revalidatePath(`/deals/${id}`);
  redirect(`/deals/${id}`);
}

export async function deleteDeal(id: string) {
  await prisma.deal.delete({ where: { id } });
  revalidatePath("/");
}

function parseRawListingFromForm(formData: FormData): RawListing | null {
  const raw = formData.get("rawListingJson");
  if (typeof raw !== "string" || !raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw) as RawListing;
  } catch {
    return null;
  }
}

function parseArvEstimateFromForm(formData: FormData): ArvEstimate | null {
  const raw = formData.get("arvEstimateJson");
  if (typeof raw !== "string" || !raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw) as ArvEstimate;
  } catch {
    return null;
  }
}

/**
 * Creates a saved deal from a normalized lead / listing (used by Deal Finder "Analyze as Deal").
 */
export async function createDealFromLead(formData: FormData) {
  const userId = await getDefaultUserId();
  const settings = await getSettings();
  const rawListing = parseRawListingFromForm(formData);
  const arvEstimate = parseArvEstimateFromForm(formData);

  const lead = rawListing ? normalizeListingToLead(rawListing, arvEstimate) : null;
  const dealInput = lead ? leadToDealInput(lead, {
    rehabLightPerSqft: settings.rehabLightPerSqft,
    rehabMediumPerSqft: settings.rehabMediumPerSqft,
    rehabHeavyPerSqft: settings.rehabHeavyPerSqft,
    rehabGutPerSqft: settings.rehabGutPerSqft,
    targetRoiPercent: settings.targetRoiPercent,
    minimumProfit: settings.minimumProfit,
    arvRuleLowPercent: Number(settings.arvRulePercentages.split(",")[0] ?? 65),
    arvRuleBasePercent: Number(settings.arvRulePercentages.split(",")[1] ?? 70),
    arvRuleHighPercent: Number(settings.arvRulePercentages.split(",")[2] ?? 75),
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
  }) : null;

  if (!dealInput) {
    redirect("/deal-finder");
  }

  const notesFromForm = stringValue(formData, "notes") || null;
  const listingNotes = rawListing ? buildLeadNotesFromListing(rawListing) : "";
  const arvNotes = arvEstimate ? formatArvEstimateNotes(arvEstimate, lead?.arvMergeDecision) : "";
  const combinedNotes = [notesFromForm, listingNotes, arvNotes].filter(Boolean).join("\n\n---\n\n");

  const property = await prisma.property.create({
    data: {
      userId,
      address: dealInput.propertyAddress,
      city: dealInput.city,
      stateProvince: dealInput.region,
      postalCode: stringValue(formData, "postalCode", dealInput.postalCode ?? "00000"),
      country: dealInput.country,
      squareFootage: dealInput.squareFootage ?? undefined,
      beds: dealInput.beds ?? undefined,
      baths: dealInput.baths ?? undefined,
      yearBuilt: dealInput.yearBuilt ?? undefined,
      propertyType: rawListing?.propertyType ?? "single_family",
      latitude: rawListing?.latitude ?? undefined,
      longitude: rawListing?.longitude ?? undefined,
    },
  });

  const deal = await prisma.deal.create({
    data: {
      userId,
      propertyId: property.id,
      title: stringValue(formData, "title", dealInput.propertyAddress),
      pipelineStage: "Analyzing",
      askingPrice: dealInput.askingPrice,
      estimatedArv: dealInput.estimatedArv,
      rehabLevel: stringValue(formData, "rehabLevel", dealInput.rehabLevel) as RehabLevel,
      manualRehabEstimate: optionalNumberValue(formData, "manualRehabEstimate"),
      expectedHoldingPeriodMonths: numberValue(formData, "expectedHoldingPeriodMonths", dealInput.holdingPeriodMonths),
      financingType: stringValue(formData, "financingType", dealInput.financingType) as FinancingType,
      interestRate: numberValue(formData, "interestRate", dealInput.interestRate),
      loanPoints: numberValue(formData, "loanPoints", dealInput.loanPoints),
      downPaymentPercentage: numberValue(formData, "downPaymentPercentage", dealInput.downPaymentPercent),
      closingCostPercentage: numberValue(formData, "closingCostPercentage", dealInput.closingCostPercent),
      sellingCostPercentage: numberValue(formData, "sellingCostPercentage", dealInput.sellingCostPercent),
      contingencyPercentage: numberValue(formData, "contingencyPercentage", dealInput.contingencyPercent),
      notes: combinedNotes || null,
    },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/deal-finder");
  redirect(`/deals/${deal.id}`);
}

export async function addComparableSale(dealId: string, formData: FormData) {
  const userId = await getDefaultUserId();
  await prisma.comparableSale.create({
    data: {
      userId,
      dealId,
      address: stringValue(formData, "address"),
      soldPrice: numberValue(formData, "soldPrice"),
      soldDate: new Date(stringValue(formData, "soldDate", new Date().toISOString())),
      squareFootage: optionalNumberValue(formData, "squareFootage"),
      beds: optionalNumberValue(formData, "beds"),
      baths: optionalNumberValue(formData, "baths"),
      distanceMiles: numberValue(formData, "distanceMiles"),
      adjustments: numberValue(formData, "adjustments"),
      adjustedValue: optionalNumberValue(formData, "adjustedValue"),
      notes: stringValue(formData, "notes") || null,
    },
  });

  revalidatePath(`/deals/${dealId}`);
}

export async function deleteComparableSale(dealId: string, compId: string) {
  await prisma.comparableSale.delete({ where: { id: compId } });
  revalidatePath(`/deals/${dealId}`);
}
