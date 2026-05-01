export type ListingCountry = "US" | "CA";

export type ListingBoundingBoxInput = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type ListingSearchInput = {
  city: string;
  region: string;
  country: ListingCountry;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  /** When set, only listings whose property type contains this string (case-insensitive). */
  propertyType?: string;
  /**
   * Optional finder strictness passed through by the UI.
   * Listing providers may ignore this; listingSearch uses it for filtering thresholds.
   */
  mode?: "strict" | "relaxed";
  /** Narrow mock inventory rows (e.g., `mock_zillow`). */
  sourceFilter?: string;
  /** Bounding box (lat/long). Providers that cannot query by map ignore or post-filter CSV rows. */
  boundingBox?: ListingBoundingBoxInput;
  /** Center for radius search (degrees). Requires `radiusMiles` for effect. */
  centerLat?: number;
  centerLng?: number;
  radiusMiles?: number;
};

export type RawListing = {
  source: string;
  sourceId: string;
  listingUrl: string | null;
  address: string;
  city: string;
  region: string;
  postalCode: string | null;
  country: ListingCountry;
  price: number | null;
  squareFootage: number | null;
  beds: number | null;
  baths: number | null;
  propertyType: string;
  daysOnMarket: number | null;
  description: string | null;
  photos: string[];
  latitude: number | null;
  longitude: number | null;
};

export type ListingProvider = {
  name: string;
  searchListings(input: ListingSearchInput): Promise<RawListing[]>;
};
