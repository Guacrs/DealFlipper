import type { ArvEstimate, ArvEstimateInput, ArvProvider } from "./types";

/** Mock regional median $/sqft (exit value proxy) until RentCast/ATTOM/manual comps. */
const MEDIAN_PRICE_PER_SQFT: Record<string, number> = {
  "us|oh|cleveland": 118,
  "us|mi|flint": 92,
  "us|wi|milwaukee": 124,
  "ca|on|toronto": 780,
  "ca|on|hamilton": 385,
};

function regionKey(country: ArvEstimateInput["country"], region: string, city: string) {
  return `${country.toLowerCase()}|${region.trim().toLowerCase()}|${city.trim().toLowerCase()}`;
}

function medianFor(input: ArvEstimateInput) {
  const key = regionKey(input.country, input.region, input.city);
  const fallback = input.country === "CA" ? 420 : 110;
  return MEDIAN_PRICE_PER_SQFT[key] ?? fallback;
}

function clampConfidence(value: number) {
  return Math.round(Math.min(60, Math.max(35, value)));
}

export const mockArvProvider: ArvProvider = {
  name: "mock",

  async estimateArv(input: ArvEstimateInput): Promise<ArvEstimate> {
    const sqft = input.squareFootage && input.squareFootage > 0 ? input.squareFootage : 1500;
    const medianPpsf = medianFor(input);
    const beds = input.beds ?? 3;
    const baths = input.baths ?? 2;

    // Light adjustments: larger homes get modestly higher implied value per foot in this mock.
    const bedAdj = 1 + Math.min(Math.max(beds - 3, -1), 2) * 0.02;
    const bathAdj = 1 + Math.min(Math.max(baths - 2, -0.5), 1.5) * 0.015;
    const condoDiscount = input.propertyType?.toLowerCase().includes("condo") ? 0.92 : 1;

    const midPpsf = medianPpsf * bedAdj * bathAdj * condoDiscount;
    const midArv = Math.round(sqft * midPpsf);
    const band = 0.07;
    const lowArv = Math.round(midArv * (1 - band));
    const highArv = Math.round(midArv * (1 + band));

    let confidence = 48;
    const notes: string[] = [
      `Mock median $/sqft for ${input.city}, ${input.region}: ${medianPpsf.toFixed(0)} (heuristic only).`,
    ];

    if (!input.squareFootage || input.squareFootage <= 0) {
      confidence -= 6;
      notes.push("Square footage missing — assumed 1500 sqft.");
    }
    if (!input.postalCode) {
      confidence -= 4;
      notes.push("Postal code missing — wider market band.");
    }

    return {
      source: "mock_arv",
      estimatedArv: midArv > 0 ? midArv : null,
      confidence: clampConfidence(confidence),
      lowArv: midArv > 0 ? lowArv : null,
      highArv: midArv > 0 ? highArv : null,
      notes,
    };
  },
};
