type StatCardProps = {
  label: string;
  value: string;
  tone?: "default" | "positive" | "warning" | "danger";
};

const toneClasses = {
  default: "border-slate-200 bg-white text-slate-950",
  positive: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  danger: "border-rose-200 bg-rose-50 text-rose-950",
};

export function StatCard({ label, value, tone = "default" }: StatCardProps) {
  return (
    <div className={`rounded-2xl border p-5 shadow-sm ${toneClasses[tone]}`}>
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
