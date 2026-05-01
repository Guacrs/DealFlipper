import type { ListingProvider, ListingSearchInput, RawListing } from "./types";

const MOCK_INVENTORY: RawListing[] = [
  {
    source: "mock_mls",
    sourceId: "us-oh-001",
    listingUrl: "https://example.com/listings/us-oh-001",
    address: "2142 W 98th St",
    city: "Cleveland",
    region: "OH",
    postalCode: "44102",
    country: "US",
    price: 118000,
    squareFootage: 1380,
    beds: 3,
    baths: 1.5,
    propertyType: "single_family",
    daysOnMarket: 78,
    description: "Estate sale — needs TLC and cosmetic updates throughout. Great bones for a flip.",
    photos: [],
    latitude: 41.48,
    longitude: -81.75,
  },
  {
    source: "mock_mls",
    sourceId: "us-oh-002",
    listingUrl: "https://example.com/listings/us-oh-002",
    address: "8801 Detroit Ave",
    city: "Cleveland",
    region: "OH",
    postalCode: "44102",
    country: "US",
    price: 198000,
    squareFootage: 1650,
    beds: 3,
    baths: 2,
    propertyType: "single_family",
    daysOnMarket: 22,
    description: "Updated kitchen, turnkey — not a distressed deal.",
    photos: [],
    latitude: 41.48,
    longitude: -81.73,
  },
  {
    source: "mock_foreclosure",
    sourceId: "us-mi-001",
    listingUrl: null,
    address: "312 S Saginaw St",
    city: "Flint",
    region: "MI",
    postalCode: "48502",
    country: "US",
    price: 72000,
    squareFootage: 1200,
    beds: 2,
    baths: 1,
    propertyType: "single_family",
    daysOnMarket: 120,
    description: "Bank owned REO. Vacant. Handyman special — sold as-is.",
    photos: [],
    latitude: 43.01,
    longitude: -83.69,
  },
  {
    source: "mock_off_market",
    sourceId: "us-wi-001",
    listingUrl: "https://example.com/off-market/us-wi-001",
    address: "45 N Water St",
    city: "Milwaukee",
    region: "WI",
    postalCode: "53202",
    country: "US",
    price: 168000,
    squareFootage: 1750,
    beds: 3,
    baths: 2,
    propertyType: "single_family",
    daysOnMarket: 41,
    description: "Motivated seller — major price reduced. Fixer upper opportunity near downtown.",
    photos: [],
    latitude: 43.04,
    longitude: -87.91,
  },
  {
    source: "mock_mls",
    sourceId: "ca-on-001",
    listingUrl: "https://example.com/listings/ca-on-001",
    address: "88 Queen St W",
    city: "Toronto",
    region: "ON",
    postalCode: "M5H 2M9",
    country: "CA",
    price: 685000,
    squareFootage: 920,
    beds: 2,
    baths: 2,
    propertyType: "condo",
    daysOnMarket: 35,
    description: "Urban condo, no distress language.",
    photos: [],
    latitude: 43.65,
    longitude: -79.38,
  },
  {
    source: "mock_mls",
    sourceId: "ca-on-002",
    listingUrl: "https://example.com/listings/ca-on-002",
    address: "402 Barton St E",
    city: "Hamilton",
    region: "ON",
    postalCode: "L8L 2Y2",
    country: "CA",
    price: 379000,
    squareFootage: 1450,
    beds: 3,
    baths: 2,
    propertyType: "single_family",
    daysOnMarket: 91,
    description: "Foreclosure nearby comps. Needs work — fixer upper, estate sale feel.",
    photos: [],
    latitude: 43.25,
    longitude: -79.84,
  },
  {
    source: "mock_zillow",
    sourceId: "zf-ny-001",
    listingUrl: "https://example.com/zillow/mock-ny-001",
    address: "120 Example St",
    city: "Brooklyn",
    region: "NY",
    postalCode: "11203",
    country: "US",
    price: 185000,
    squareFootage: 1100,
    beds: 3,
    baths: 1,
    propertyType: "single_family",
    daysOnMarket: 88,
    description: "As-is handyman special. Estate — needs full cosmetic and some systems work.",
    photos: [],
    latitude: 40.65,
    longitude: -73.92,
  },
  {
    source: "mock_zillow",
    sourceId: "zf-ny-002",
    listingUrl: "https://example.com/zillow/mock-ny-002",
    address: "55 Fixer Ln",
    city: "Bronx",
    region: "NY",
    postalCode: "10461",
    country: "US",
    price: 210000,
    squareFootage: 1250,
    beds: 3,
    baths: 2,
    propertyType: "single_family",
    daysOnMarket: 102,
    description: "Vacant REO feel. Sold as-is — major price reduction. Fixer upper.",
    photos: [],
    latitude: 40.84,
    longitude: -73.83,
  },
];

function normalizeToken(value: string) {
  return value.trim().toLowerCase();
}

export const mockListingProvider: ListingProvider = {
  name: "mock",

  async searchListings(input: ListingSearchInput) {
    const city = normalizeToken(input.city);
    const region = normalizeToken(input.region);
    const limit = Math.min(Math.max(input.limit ?? 25, 1), 50);
    const minPrice = input.minPrice ?? 0;
    const maxPrice = input.maxPrice ?? Number.POSITIVE_INFINITY;
    const typeFilter = input.propertyType?.trim().toLowerCase();
    const sourceFilter = input.sourceFilter?.trim().toLowerCase();

    const filtered = MOCK_INVENTORY.filter((listing) => {
      if (normalizeToken(listing.city) !== city) return false;
      if (normalizeToken(listing.region) !== region) return false;
      if (listing.country !== input.country) return false;
      if (sourceFilter && sourceFilter !== "all" && normalizeToken(listing.source) !== sourceFilter) return false;
      const price = listing.price ?? 0;
      if (price < minPrice || price > maxPrice) return false;
      if (typeFilter && typeFilter !== "all" && !listing.propertyType.toLowerCase().includes(typeFilter)) return false;
      return true;
    });

    return filtered.slice(0, limit);
  },
};
