import type { ListingProvider, ListingSearchInput, RawListing } from "./types";

const APIFY_BASE_URL = "https://api.apify.com/v2";

type ApifyRecord = Record<string, unknown>;

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,]/g, "").trim();
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function pickString(record: ApifyRecord, keys: string[]): string | null {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }
  return null;
}

function pickNumber(record: ApifyRecord, keys: string[]): number | null {
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value != null) return value;
  }
  return null;
}

function pickPhotos(record: ApifyRecord): string[] {
  const candidates = [record.photos, record.images, record.photoUrls, record.imageUrls];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate
        .map((item) => (typeof item === "string" ? item : typeof item === "object" && item && "url" in item ? asString((item as Record<string, unknown>).url) : null))
        .filter((item): item is string => Boolean(item));
    }
  }
  return [];
}

function mapPropertyType(raw: string | undefined): string | null {
  if (!raw || raw === "all") return null;
  const lower = raw.toLowerCase();
  if (lower.includes("condo")) return "Condo";
  if (lower.includes("townhouse") || lower.includes("townhome")) return "Townhouse";
  if (lower.includes("manufactured") || lower.includes("mobile")) return "Manufactured";
  if (lower.includes("multi") || lower.includes("duplex") || lower.includes("triplex")) return "Multi-Family";
  if (lower.includes("apartment")) return "Apartment";
  if (lower.includes("land") || lower.includes("lot")) return "Land";
  return "Single Family";
}

function toRawListing(record: ApifyRecord, fallbackCountry: "US" | "CA"): RawListing | null {
  const sourceId = pickString(record, ["id", "listingId", "mlsNumber", "uid"]);
  const address = pickString(record, ["formattedAddress", "address", "fullAddress", "streetAddress", "addressLine1"]);
  const city = pickString(record, ["city"]);
  const region = pickString(record, ["state", "province", "region"]);
  const postalCode = pickString(record, ["zipCode", "postalCode", "zip"]);

  if (!sourceId || !address || !city || !region) {
    console.warn("[apifyListingProvider] Malformed record skipped (missing id/address/city/region)");
    return null;
  }

  const listingUrl = pickString(record, ["listingUrl", "url", "sourceUrl", "detailUrl"]);
  const description = pickString(record, ["description", "publicRemarks", "remarks"]);
  const propertyType = pickString(record, ["propertyType", "type"]) ?? "single_family";
  const country = (pickString(record, ["country"])?.toUpperCase() as "US" | "CA" | null) ?? fallbackCountry;

  return {
    source: "apify",
    sourceId,
    listingUrl,
    address,
    city,
    region,
    postalCode,
    country: country === "US" || country === "CA" ? country : fallbackCountry,
    price: pickNumber(record, ["price", "listPrice", "askingPrice"]),
    squareFootage: pickNumber(record, ["squareFootage", "livingArea", "sqft"]),
    beds: pickNumber(record, ["bedrooms", "beds"]),
    baths: pickNumber(record, ["bathrooms", "baths"]),
    propertyType,
    daysOnMarket: pickNumber(record, ["daysOnMarket", "dom"]),
    description,
    photos: pickPhotos(record),
    latitude: pickNumber(record, ["latitude", "lat"]),
    longitude: pickNumber(record, ["longitude", "lng", "lon"]),
  };
}

function createApifyListingProvider(token: string, actorId: string): ListingProvider {
  return {
    name: "apify",
    async searchListings(input: ListingSearchInput): Promise<RawListing[]> {
      if (input.country !== "CA" && input.country !== "US") {
        console.info("[apifyListingProvider] Unsupported country:", input.country);
        return [];
      }

      const payload = {
        city: input.city,
        region: input.region,
        state: input.region,
        province: input.region,
        country: input.country,
        maxPrice: input.maxPrice,
        minPrice: input.minPrice,
        limit: Math.min(Math.max(input.limit ?? 25, 1), 100),
        maxItems: Math.min(Math.max(input.limit ?? 25, 1), 100),
        propertyType: mapPropertyType(input.propertyType ?? undefined),
      };

      const url = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?format=json&clean=true`;

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          cache: "no-store",
        });

        if (!response.ok) {
          console.warn(`[apifyListingProvider] Request failed (${response.status})`);
          return [];
        }

        const body = (await response.json().catch(() => null)) as unknown;
        if (!Array.isArray(body)) {
          console.warn("[apifyListingProvider] Malformed response: expected array");
          return [];
        }

        return body
          .map((item) => toRawListing((item ?? {}) as ApifyRecord, input.country))
          .filter((row): row is RawListing => Boolean(row))
          .slice(0, Math.min(Math.max(input.limit ?? 25, 1), 100));
      } catch (error) {
        console.warn("[apifyListingProvider] Network/parsing error", error);
        return [];
      }
    },
  };
}

export function getApifyListingProvider(): ListingProvider {
  const token = process.env.APIFY_TOKEN?.trim();
  const actorId = process.env.APIFY_ACTOR_ID?.trim();

  if (!token) {
    throw new Error("APIFY_TOKEN is required when LISTING_PROVIDER=apify. Set it in your environment or .env file.");
  }

  if (!actorId) {
    throw new Error("APIFY_ACTOR_ID is required when LISTING_PROVIDER=apify. Set it in your environment or .env file.");
  }

  return createApifyListingProvider(token, actorId);
}
