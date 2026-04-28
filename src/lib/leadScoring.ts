import { clamp } from "@/lib/analysis";

export type LeadInput = {
  askingPrice: number | null;
  estimatedArv: number | null;
  estimatedEquity: number | null;
  daysOnMarket: number | null;
  distressSignals: string;
  riskFlags: string | null;
  marketDemandScore?: number | null;
  market?: {
    liquidityScore: number;
  } | null;
};

export type LeadScore = {
  opportunityScore: number;
  marginPotential: number;
  demandLiquidity: number;
  riskLevel: number;
};

export function scoreLead(lead: LeadInput): LeadScore {
  const arv = lead.estimatedArv ?? 0;
  const price = lead.askingPrice ?? arv;

  // Margin potential formula: estimated discount to ARV plus available equity, capped to a 45-point contribution.
  const arvGap = arv > 0 ? clamp(((arv - price) / arv) / 0.35 * 35, 0, 35) : 0;
  const equityScore = arv > 0 ? clamp(((lead.estimatedEquity ?? 0) / arv) / 0.30 * 10, 0, 10) : 0;
  const marginPotential = arvGap + equityScore;

  // Demand/liquidity formula: market demand baseline plus DOM urgency, capped to a 30-point contribution.
  const marketDemand = clamp(lead.marketDemandScore ?? lead.market?.liquidityScore ?? 65, 0, 100) * 0.2;
  const domScore = lead.daysOnMarket ? clamp((lead.daysOnMarket / 90) * 10, 0, 10) : 5;
  const demandLiquidity = marketDemand + domScore;

  const distressCount = lead.distressSignals.split(",").filter(Boolean).length;
  const riskCount = lead.riskFlags?.split(",").filter(Boolean).length ?? 0;

  // Risk formula: distress creates motivation, but explicit risk flags reduce the 25-point risk contribution.
  const riskLevel = clamp(18 + distressCount * 2 - riskCount * 5, 0, 25);

  return {
    opportunityScore: Math.round(clamp(marginPotential + demandLiquidity + riskLevel, 0, 100)),
    marginPotential: Math.round(marginPotential),
    demandLiquidity: Math.round(demandLiquidity),
    riskLevel: Math.round(riskLevel),
  };
}
