import type { ListingProvider } from "./types";

/** County tax / sheriff / auction notices. Stub: wire per jurisdiction CSV/API. */
export const countyAuctionListingProvider: ListingProvider = {
  name: "county_auction",
  async searchListings() {
    console.info("[countyAuctionListingProvider] Not implemented yet — returns empty array.");
    return [];
  },
};
