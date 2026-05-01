import type { ListingProvider } from "./types";

/** Fannie Mae HomePath REO inventory. Stub until public/API or export feed is wired. */
export const homepathListingProvider: ListingProvider = {
  name: "homepath",
  async searchListings() {
    console.info("[homepathListingProvider] Not implemented yet — returns empty array.");
    return [];
  },
};
