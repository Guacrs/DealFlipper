import type { ListingProvider } from "./types";
import { getApifyListingProvider } from "./apifyListingProvider";
import { mockListingProvider } from "./mockListingProvider";
import { getRentCastListingProvider } from "./rentcastListingProvider";

/**
 * Resolve the active listing data provider. Defaults to mock until RentCast/ATTOM/etc. are wired.
 */
export function getListingProvider(name = process.env.LISTING_PROVIDER ?? "mock"): ListingProvider {
  if (name === "mock") {
    return mockListingProvider;
  }

  if (name === "rentcast") {
    return getRentCastListingProvider();
  }

  if (name === "apify") {
    return getApifyListingProvider();
  }

  throw new Error(
    `Unknown LISTING_PROVIDER "${name}". Supported values: mock, rentcast, apify. Future: attom, realtor_ddf, manual_csv.`,
  );
}
