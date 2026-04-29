import type { ArvEstimate, ArvEstimateInput, ArvProvider } from "./types";

const DEFAULT_BASE_URL = "https://api.rentcast.io/v1";

type RentCastValueResponse = {
  price?: number;
  priceRangeLow?: number;
  priceRangeHigh?: number;
  comparables?: unknown[];
  message?: string;
  error?: string;
};

function mapPropertyTypeForRentCast(raw: string | null | undefined): string {
  if (!raw?.trim()) {
    return "Single Family";
  }

  const lower = raw.toLowerCase();
  if (lower.includes("condo")) return "Condo";
  if (lower.includes("townhouse") || lower.includes("townhome")) return "Townhouse";
  if (lower.includes("manufactured") || lower.includes("mobile")) return "Manufactured";
  if (lower.includes("multi") || lower.includes("duplex") || lower.includes("triplex")) return "Multi-Family";
  if (lower.includes("apartment")) return "Apartment";
  if (lower.includes("land") || lower.includes("lot")) return "Land";
  if (lower.includes("single") || lower.includes("sfr") || lower.includes("sfh")) return "Single Family";

  return "Single Family";
}

function buildFullAddress(input: ArvEstimateInput): string | null {
  const street = input.address?.trim();
  const city = input.city.trim();
  const state = input.region.trim();
  const zip = input.postalCode?.trim().replace(/\s+/g, " ") ?? "";

  if (street && city && state && zip) {
    return `${street}, ${city}, ${state}, ${zip}`;
  }

  if (street && city && state) {
    return `${street}, ${city}, ${state}`;
  }

  return null;
}

function confidenceFromResponse(price: number | undefined, comparables: unknown[] | undefined): number {
  if (!price || price <= 0) {
    return 0;
  }

  const compCount = comparables?.length ?? 0;
  // RentCast returns an 85% confidence band via priceRangeLow/High; comp depth adds face validity.
  let score = 68;
  if (compCount >= 15) score += 12;
  else if (compCount >= 10) score += 8;
  else if (compCount >= 5) score += 4;

  return Math.min(88, Math.max(40, score));
}

function createRentCastArvProvider(apiKey: string, baseUrl = process.env.RENTCAST_API_BASE ?? DEFAULT_BASE_URL): ArvProvider {
  const normalizedBase = baseUrl.replace(/\/$/, "");

  return {
    name: "rentcast",

    async estimateArv(input: ArvEstimateInput): Promise<ArvEstimate> {
      if (input.country !== "US") {
        return {
          source: "rentcast",
          estimatedArv: null,
          confidence: 0,
          notes: ["RentCast property valuation is available for US addresses only."],
        };
      }

      const fullAddress = buildFullAddress(input);
      if (!fullAddress) {
        return {
          source: "rentcast",
          estimatedArv: null,
          confidence: 0,
          notes: ["RentCast requires a street address, city, state, and ZIP for best accuracy. Provide listing address and postal code."],
        };
      }

      const params = new URLSearchParams();
      params.set("address", fullAddress);
      params.set("propertyType", mapPropertyTypeForRentCast(input.propertyType));

      if (input.beds != null && Number.isFinite(input.beds)) {
        params.set("bedrooms", String(input.beds));
      }
      if (input.baths != null && Number.isFinite(input.baths)) {
        params.set("bathrooms", String(input.baths));
      }
      if (input.squareFootage != null && input.squareFootage > 0) {
        params.set("squareFootage", String(Math.round(input.squareFootage)));
      }

      params.set("maxRadius", process.env.RENTCAST_AVM_MAX_RADIUS ?? "5");
      params.set("daysOld", process.env.RENTCAST_AVM_DAYS_OLD ?? "270");
      params.set("compCount", process.env.RENTCAST_AVM_COMP_COUNT ?? "20");

      const url = `${normalizedBase}/avm/value?${params.toString()}`;

      try {
        const response = await fetch(url, {
          headers: {
            "X-Api-Key": apiKey,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        const body = (await response.json().catch(() => ({}))) as RentCastValueResponse;

        if (!response.ok) {
          const message =
            typeof body.message === "string"
              ? body.message
              : typeof body.error === "string"
                ? body.error
                : `RentCast HTTP ${response.status}`;

          return {
            source: "rentcast",
            estimatedArv: null,
            confidence: 0,
            notes: [`RentCast request failed (${response.status}): ${message}`],
          };
        }

        const price = typeof body.price === "number" && body.price > 0 ? body.price : null;
        if (!price) {
          return {
            source: "rentcast",
            estimatedArv: null,
            confidence: 0,
            notes: [
              "RentCast returned no property value (price missing or zero). The address may be unresolved or unsupported.",
              ...(typeof body.message === "string" ? [body.message] : []),
            ],
          };
        }

        const low = typeof body.priceRangeLow === "number" && body.priceRangeLow > 0 ? body.priceRangeLow : null;
        const high = typeof body.priceRangeHigh === "number" && body.priceRangeHigh > 0 ? body.priceRangeHigh : null;
        const compCount = Array.isArray(body.comparables) ? body.comparables.length : 0;

        return {
          source: "rentcast",
          estimatedArv: Math.round(price),
          confidence: confidenceFromResponse(price, body.comparables),
          lowArv: low ? Math.round(low) : null,
          highArv: high ? Math.round(high) : null,
          notes: [
            `RentCast AVM value estimate (ARV proxy) for: ${fullAddress}`,
            compCount ? `Comparable sales used: ${compCount}` : "No comparable count returned.",
          ],
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return {
          source: "rentcast",
          estimatedArv: null,
          confidence: 0,
          notes: [`RentCast network or parse error: ${message}`],
        };
      }
    },
  };
}

/**
 * RentCast `/avm/value` integration (US only). Requires `RENTCAST_API_KEY`.
 * @throws Error if the API key is missing (misconfiguration).
 */
export function getRentCastArvProvider(): ArvProvider {
  const apiKey = process.env.RENTCAST_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "RENTCAST_API_KEY is required when ARV_PROVIDER=rentcast. Set it in your environment or .env file.",
    );
  }

  return createRentCastArvProvider(apiKey);
}
