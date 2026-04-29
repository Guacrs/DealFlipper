export type ArvCountry = "US" | "CA";

export type ArvEstimateInput = {
  address?: string;
  city: string;
  region: string;
  postalCode?: string | null;
  country: ArvCountry;
  squareFootage?: number | null;
  beds?: number | null;
  baths?: number | null;
  propertyType?: string | null;
};

export type ArvEstimate = {
  source: string;
  estimatedArv: number | null;
  confidence: number;
  lowArv?: number | null;
  highArv?: number | null;
  notes?: string[];
};

export type ArvProvider = {
  name: string;
  estimateArv(input: ArvEstimateInput): Promise<ArvEstimate>;
};
