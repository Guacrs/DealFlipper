import { readFile } from "node:fs/promises";
import type { ListingProvider, ListingSearchInput, RawListing } from "./types";
import { listingInBoundingBox, listingWithinRadius } from "./geoSearch";

type CsvRow = Record<string, string>;

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  const cleaned = value.replace(/[$,]/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === "\"") {
      if (inQuotes && line[i + 1] === "\"") {
        current += "\"";
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

function parseCsv(content: string): CsvRow[] {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const rawHeaders = parseCsvLine(lines[0]);
  const headers = rawHeaders.map((header) => normalizeHeader(header));

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: CsvRow = {};
    for (let i = 0; i < headers.length; i += 1) {
      row[headers[i]] = values[i] ?? "";
    }
    return row;
  });
}

function pick(row: CsvRow, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = row[normalizeHeader(key)];
    if (value && value.trim().length > 0) return value.trim();
  }
  return undefined;
}

function toRawListing(row: CsvRow, index: number): RawListing | null {
  const listingUrl = pick(row, ["url", "listingUrl"]);
  const address = pick(row, ["address"]);
  const city = pick(row, ["city"]);
  const region = pick(row, ["state", "province", "region"]);

  if (!address || !city || !region) {
    return null;
  }

  const sourceId = pick(row, ["sourceId", "id", "listingId"]) ?? `${normalizeToken(city)}-${normalizeToken(region)}-${index}`;
  const countryRaw = pick(row, ["country"]) ?? "";
  const country = normalizeToken(countryRaw) === "ca" || normalizeToken(countryRaw) === "canada" ? "CA" : "US";
  const propertyType = pick(row, ["propertyType", "type"]) ?? "single_family";
  const photo = pick(row, ["photo", "photoUrl", "image", "imageUrl"]);

  return {
    source: "octoparse_csv",
    sourceId,
    listingUrl: listingUrl ?? null,
    address,
    city,
    region,
    postalCode: pick(row, ["zip", "postalCode", "zipCode"]) ?? null,
    country,
    price: parseNumber(pick(row, ["price"])),
    squareFootage: parseNumber(pick(row, ["sqft", "squareFootage", "livingArea"])),
    beds: parseNumber(pick(row, ["beds", "bedrooms"])),
    baths: parseNumber(pick(row, ["baths", "bathrooms"])),
    propertyType,
    daysOnMarket: parseNumber(pick(row, ["daysOnMarket", "dom"])),
    description: pick(row, ["description", "remarks"]) ?? null,
    photos: photo ? [photo] : [],
    latitude: parseNumber(pick(row, ["latitude", "lat"])),
    longitude: parseNumber(pick(row, ["longitude", "lng", "lon"])),
  };
}

/** City/region/country filtering for CSV imports (Octoparse export). */
function matchesListingSearchBasics(listing: RawListing, input: ListingSearchInput): boolean {
  if (normalizeToken(listing.city) !== normalizeToken(input.city)) return false;
  if (normalizeToken(listing.region) !== normalizeToken(input.region)) return false;
  if (listing.country !== input.country) return false;

  const typeFilter = input.propertyType?.trim().toLowerCase();
  if (typeFilter && typeFilter !== "all" && !listing.propertyType.toLowerCase().includes(typeFilter)) return false;

  const minPrice = input.minPrice ?? 0;
  const maxPrice = input.maxPrice ?? Number.POSITIVE_INFINITY;
  const price = listing.price ?? 0;
  if (price < minPrice || price > maxPrice) return false;

  if (!listingInBoundingBox(listing, input.boundingBox)) return false;
  if (!listingWithinRadius(listing, input.centerLat, input.centerLng, input.radiusMiles)) return false;

  return true;
}

export function createOctoparseCsvListingProvider(csvPath: string): ListingProvider {
  return {
    name: "octoparse_csv",
    async searchListings(input: ListingSearchInput): Promise<RawListing[]> {
      let fileContent = "";
      try {
        fileContent = await readFile(csvPath, "utf8");
      } catch (error) {
        console.warn(`[octoparseCsvListingProvider] Could not read CSV at ${csvPath}`, error);
        return [];
      }

      const rows = parseCsv(fileContent);
      const geoOnly =
        input.boundingBox != null ||
        (input.centerLat != null && input.centerLng != null && input.radiusMiles != null && input.radiusMiles > 0);

      let mapped = rows
        .map((row, idx) => toRawListing(row, idx + 1))
        .filter((row): row is RawListing => Boolean(row));

      if (geoOnly) {
        mapped = mapped.filter((listing) =>
          listingInBoundingBox(listing, input.boundingBox) &&
          listingWithinRadius(listing, input.centerLat, input.centerLng, input.radiusMiles),
        );
      } else {
        mapped = mapped.filter((listing) => matchesListingSearchBasics(listing, input));
      }

      const limit = Math.min(Math.max(input.limit ?? 25, 1), 200);
      return mapped.slice(0, limit);
    },
  };
}

export function getOctoparseCsvListingProvider(): ListingProvider {
  const csvPath = process.env.OCTOPARSE_CSV_PATH?.trim();
  if (!csvPath) {
    throw new Error(
      "OCTOPARSE_CSV_PATH is required when LISTING_PROVIDER=octoparse_csv (or LISTING_PROVIDERS includes octoparse_csv).",
    );
  }
  return createOctoparseCsvListingProvider(csvPath);
}
