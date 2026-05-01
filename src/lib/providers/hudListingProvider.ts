import type { ListingProvider } from "./types";

/**
 * HUD HomeStore listings (see https://www.hud.gov/helping-americans/homes-for-sale).
 * Stub: integrate allowed API/CSV/sync when decided.
 */
export const hudListingProvider: ListingProvider = {
  name: "hud",
  async searchListings() {
    console.info("[hudListingProvider] Not implemented yet — returns empty array.");
    return [];
  },
};
