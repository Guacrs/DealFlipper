"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getDefaultUserId, getSettings } from "@/lib/deals";
import { fallbackSettings, type FinancingType, type RehabLevel } from "@/lib/analysis";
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
