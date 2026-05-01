import type { ListingProvider, ListingSearchInput, RawListing } from "./types";
import { listingInBoundingBox, listingWithinRadius } from "./geoSearch";

const DEFAULT_BASE_URL = "https://api.rentcast.io/v1";

type RentCastSaleListing = {
  id?: string;
  formattedAddress?: string;
  addressLine1?: string;
  addressLine2?: string | null;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: number;
  longitude?: number;
  propertyType?: string;
  bedrooms?: number;
  bathrooms?: number;
  squareFootage?: number;
  status?: string;
  price?: number;
  daysOnMarket?: number;
  listingType?: string;
  mlsNumber?: string;
  description?: string;
  photos?: Array<{ href?: string; url?: string } | string>;
  url?: string;
  listingUrl?: string;
  sourceUrl?: string;
};

function mapPropertyTypeForRentCast(raw: string | undefined): string | null {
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

function listingPhotos(value: RentCastSaleListing["photos"]): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((photo) => {
      if (typeof photo === "string") return photo;
      return photo.url ?? photo.href ?? null;
    })
    .filter((photo): photo is string => typeof photo === "string" && photo.length > 0);
}

function toRawListing(row: RentCastSaleListing): RawListing | null {
  const sourceId = row.id ?? row.mlsNumber;
  const city = row.city;
  const region = row.state;
  const address = row.formattedAddress ?? row.addressLine1;

  if (!sourceId || !city || !region || !address) {
    return null;
  }

  return {
    source: "rentcast",
    sourceId,
    listingUrl: row.listingUrl ?? row.sourceUrl ?? row.url ?? null,
    address,
    city,
    region,
    postalCode: row.zipCode ?? null,
    country: "US",
    price: typeof row.price === "number" ? row.price : null,
    squareFootage: typeof row.squareFootage === "number" ? row.squareFootage : null,
    beds: typeof row.bedrooms === "number" ? row.bedrooms : null,
    baths: typeof row.bathrooms === "number" ? row.bathrooms : null,
    propertyType: row.propertyType ?? "single_family",
    daysOnMarket: typeof row.daysOnMarket === "number" ? row.daysOnMarket : null,
    description: row.description ?? null,
    photos: listingPhotos(row.photos),
    latitude: typeof row.latitude === "number" ? row.latitude : null,
    longitude: typeof row.longitude === "number" ? row.longitude : null,
  };
}

function createRentCastListingProvider(
  apiKey: string,
  baseUrl = process.env.RENTCAST_API_BASE ?? DEFAULT_BASE_URL,
): ListingProvider {
  const normalizedBase = baseUrl.replace(/\/$/, "");

  return {
    name: "rentcast",
    async searchListings(input: ListingSearchInput): Promise<RawListing[]> {
      if (input.country !== "US") {
        console.info(
          "[rentcastListingProvider] Active sale listings API is US-only; returning empty for country:",
          input.country,
        );
        return [];
      }

      const params = new URLSearchParams();
      params.set("city", input.city);
      params.set("state", input.region);
      params.set("status", "Active");
      params.set("limit", String(Math.min(Math.max(input.limit ?? 50, 1), 500)));
      params.set("offset", "0");

      const mappedType = mapPropertyTypeForRentCast(input.propertyType);
      if (mappedType) params.set("propertyType", mappedType);

      if (Number.isFinite(input.minPrice) || Number.isFinite(input.maxPrice)) {
        const min = Number.isFinite(input.minPrice) ? Number(input.minPrice) : 0;
        const max = Number.isFinite(input.maxPrice) ? Number(input.maxPrice) : 100_000_000;
        params.set("price", `${Math.max(0, Math.round(min))}-${Math.max(0, Math.round(max))}`);
      }

      const url = `${normalizedBase}/listings/sale?${params.toString()}`;

      try {
        const response = await fetch(url, {
          headers: {
            "X-Api-Key": apiKey,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        if (!response.ok) {
          console.warn(`[rentcastListingProvider] Request failed (${response.status})`);
          return [];
        }

        const body = (await response.json().catch(() => null)) as unknown;
        if (!Array.isArray(body)) {
          console.warn("[rentcastListingProvider] Malformed response: expected array");
          return [];
        }

        return body
          .map((row) => toRawListing(row as RentCastSaleListing))
          .filter((row): row is RawListing => Boolean(row))
          .filter((row) => listingInBoundingBox(row, input.boundingBox))
          .filter((row) => listingWithinRadius(row, input.centerLat, input.centerLng, input.radiusMiles));
      } catch (error) {
        console.warn("[rentcastListingProvider] Network/parsing error", error);
        return [];
      }
    },
  };
}

export function getRentCastListingProvider(): ListingProvider {
  const apiKey = process.env.RENTCAST_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "RENTCAST_API_KEY is required when using the rentcast listing provider (LISTING_PROVIDER or LISTING_PROVIDERS).",
    );
  }
  return createRentCastListingProvider(apiKey);
}
