import type { ArvProvider } from "./types";
import { mockArvProvider } from "./mockArvProvider";
import { getRentCastArvProvider } from "./rentcastArvProvider";

/**
 * Active ARV data source for deal-finder. Override with ARV_PROVIDER env when adding RentCast, ATTOM, etc.
 */
export function getArvProvider(name = process.env.ARV_PROVIDER ?? "mock"): ArvProvider {
  if (name === "mock") {
    return mockArvProvider;
  }

  if (name === "rentcast") {
    return getRentCastArvProvider();
  }

  throw new Error(
    `Unknown ARV_PROVIDER "${name}". Supported values: mock, rentcast. Future: attom, manual_comp, realtor_ddf.`,
  );
}
