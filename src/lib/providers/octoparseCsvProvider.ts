import { readFile } from "node:fs/promises";
import type { ListingProvider, ListingSearchInput, RawListing } from "./types";

type CsvRow = Record<string, string>;

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function parseNumber(value: string | null | undefined): number | null {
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

function pick(row: CsvRow, keys: string[]): string | null {
  for (const key of keys) {
    const value = row[normalizeHeader(key)];
    if (value && value.trim().length > 0) return value.trim();
  }
  return null;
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
  const country = normalizeToken(pick(row, ["country"]) ?? "US") === "ca" ? "CA" : "US";
  const propertyType = pick(row, ["propertyType", "type"]) ?? "single_family";
  const photo = pick(row, ["photo", "photoUrl", "image", "imageUrl"]);

  return {
    source: "octoparse_csv",
    sourceId,
    listingUrl,
    address,
    city,
    region,
    postalCode: pick(row, ["zip", "postalCode", "zipCode"]),
    country,
    price: parseNumber(pick(row, ["price"])),
    squareFootage: parseNumber(pick(row, ["sqft", "squareFootage", "livingArea"])),
    beds: parseNumber(pick(row, ["beds", "bedrooms"])),
    baths: parseNumber(pick(row, ["baths", "bathrooms"])),
    propertyType,
    daysOnMarket: parseNumber(pick(row, ["daysOnMarket", "dom"])),
    description: pick(row, ["description", "remarks"]),
    photos: photo ? [photo] : [],
    latitude: parseNumber(pick(row, ["latitude", "lat"])),
    longitude: parseNumber(pick(row, ["longitude", "lng", "lon"])),
  };
}

export function createOctoparseCsvProvider(csvPath: string): ListingProvider {
  return {
    name: "octoparse_csv",
    async searchListings(input: ListingSearchInput): Promise<RawListing[]> {
      let fileContent = "";
      try {
        fileContent = await readFile(csvPath, "utf8");
      } catch (error) {
        console.warn(`[octoparseCsvProvider] Could not read CSV at ${csvPath}`, error);
        return [];
      }

      const rows = parseCsv(fileContent);
      const normalizedCity = normalizeToken(input.city);
      const normalizedRegion = normalizeToken(input.region);
      const typeFilter = input.propertyType?.trim().toLowerCase();
      const minPrice = input.minPrice ?? 0;
      const maxPrice = input.maxPrice ?? Number.POSITIVE_INFINITY;
      const limit = Math.min(Math.max(input.limit ?? 25, 1), 200);

      return rows
        .map((row, index) => toRawListing(row, index + 1))
        .filter((row): row is RawListing => Boolean(row))
        .filter((listing) => {
          if (normalizeToken(listing.city) !== normalizedCity) return false;
          if (normalizeToken(listing.region) !== normalizedRegion) return false;
          if (listing.country !== input.country) return false;
          if (typeFilter && typeFilter !== "all" && !listing.propertyType.toLowerCase().includes(typeFilter)) return false;
          const price = listing.price ?? 0;
          if (price < minPrice || price > maxPrice) return false;
          return true;
        })
        .slice(0, limit);
    },
  };
}

export function getOctoparseCsvProvider(): ListingProvider {
  const csvPath = process.env.OCTOPARSE_CSV_PATH?.trim();
  if (!csvPath) {
    throw new Error(
      "OCTOPARSE_CSV_PATH is required when LISTING_PROVIDER=octoparse_csv. Set it in your environment or .env file.",
    );
  }

  return createOctoparseCsvProvider(csvPath);
}
