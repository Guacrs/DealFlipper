"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { defaultAssumptions, type FinancingType, type RehabLevel } from "@/lib/analysis";
import { prisma } from "@/lib/prisma";

function numberValue(formData: FormData, key: string, fallback = 0) {
  const raw = formData.get(key);
  if (raw === null || raw === "") {
    return fallback;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function optionalNumberValue(formData: FormData, key: string) {
  const raw = formData.get(key);
  if (raw === null || raw === "") {
    return null;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringValue(formData: FormData, key: string, fallback = "") {
  const raw = formData.get(key);
  return typeof raw === "string" && raw.trim() ? raw.trim() : fallback;
}

function dealPayload(formData: FormData) {
  const financingType = stringValue(formData, "financingType", "cash") as FinancingType;

  return {
    propertyAddress: stringValue(formData, "propertyAddress"),
    city: stringValue(formData, "city"),
    stateProvince: stringValue(formData, "stateProvince"),
    country: stringValue(formData, "country", "USA"),
    askingPrice: numberValue(formData, "askingPrice"),
    squareFootage: optionalNumberValue(formData, "squareFootage"),
    beds: optionalNumberValue(formData, "beds"),
    baths: optionalNumberValue(formData, "baths"),
    yearBuilt: optionalNumberValue(formData, "yearBuilt"),
    estimatedArv: optionalNumberValue(formData, "estimatedArv"),
    rehabLevel: stringValue(formData, "rehabLevel", "moderate") as RehabLevel,
    manualRehabEstimate: optionalNumberValue(formData, "manualRehabEstimate"),
    expectedHoldingPeriodMonths: numberValue(
      formData,
      "expectedHoldingPeriodMonths",
      defaultAssumptions.holdingPeriodMonths,
    ),
    financingType,
    interestRate: numberValue(
      formData,
      "interestRate",
      financingType === "hard_money" ? defaultAssumptions.hardMoneyInterestRate : 0,
    ),
    loanPoints: numberValue(
      formData,
      "loanPoints",
      financingType === "hard_money" ? defaultAssumptions.hardMoneyPoints : 0,
    ),
    downPaymentPercentage: numberValue(formData, "downPaymentPercentage", financingType === "cash" ? 100 : 20),
    closingCostPercentage: numberValue(formData, "closingCostPercentage", defaultAssumptions.closingCostPercent),
    sellingCostPercentage: numberValue(formData, "sellingCostPercentage", defaultAssumptions.sellingCostPercent),
    contingencyPercentage: numberValue(formData, "contingencyPercentage", defaultAssumptions.contingencyPercent),
    notes: stringValue(formData, "notes") || null,
  };
}

export async function createDeal(formData: FormData) {
  const deal = await prisma.deal.create({
    data: dealPayload(formData),
  });

  revalidatePath("/");
  redirect(`/deals/${deal.id}`);
}

export async function updateDeal(id: string, formData: FormData) {
  await prisma.deal.update({
    where: { id },
    data: dealPayload(formData),
  });

  revalidatePath("/");
  revalidatePath(`/deals/${id}`);
  redirect(`/deals/${id}`);
}

export async function deleteDeal(id: string) {
  await prisma.deal.delete({
    where: { id },
  });

  revalidatePath("/");
}
