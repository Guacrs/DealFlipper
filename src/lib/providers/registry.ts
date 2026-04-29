import type { ListingProvider } from "./types";
import { mockListingProvider } from "./mockListingProvider";

/**
 * Resolve the active listing data provider. Defaults to mock until RentCast/ATTOM/etc. are wired.
 */
export function getListingProvider(name = process.env.LISTING_PROVIDER ?? "mock"): ListingProvider {
  if (name === "mock") {
    return mockListingProvider;
  }

  throw new Error(
    `Unknown LISTING_PROVIDER "${name}". Supported values: mock. Future: rentcast, attom, realtor_ddf, manual_csv, apify.`,
  );
}
