import type { ListingProvider } from "./types";

/** Freddie Mac HomeSteps REO listings. Stub until feed/API is wired. */
export const homestepsListingProvider: ListingProvider = {
  name: "homesteps",
  async searchListings() {
    console.info("[homestepsListingProvider] Not implemented yet — returns empty array.");
    return [];
  },
};
