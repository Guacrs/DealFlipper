import type { Recommendation } from "@/lib/analysis";

type BadgeTone = "green" | "yellow" | "red" | "slate" | "blue";

const toneClasses: Record<BadgeTone, string> = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  yellow: "border-amber-200 bg-amber-50 text-amber-700",
  red: "border-rose-200 bg-rose-50 text-rose-700",
  slate: "border-slate-200 bg-slate-100 text-slate-700",
  blue: "border-sky-200 bg-sky-50 text-sky-700",
};

export function Badge({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function recommendationTone(recommendation: Recommendation): BadgeTone {
  if (recommendation === "Offer") return "green";
  if (recommendation === "Review") return "yellow";
  return "red";
}

export function scoreTone(score: number): BadgeTone {
  if (score >= 75) return "green";
  if (score >= 50) return "yellow";
  return "red";
}

export function pipelineTone(status: string): BadgeTone {
  if (status === "Offer" || status === "Closed") return "green";
  if (status === "Analyzing") return "blue";
  if (status === "Passed") return "red";
  return "slate";
}
