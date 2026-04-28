import Link from "next/link";
import { Badge, recommendationTone } from "@/components/Badge";
import { DeleteDealButton } from "@/components/DeleteDealButton";
import { analyzeDeal } from "@/lib/analysis";
import { formatCurrency, formatPercent } from "@/lib/format";
import { getDeals } from "@/lib/deals";
import { dealToAnalysisInput } from "@/lib/mappers";

export default async function DashboardPage() {
  const deals = await getDeals();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl bg-slate-950 px-6 py-8 text-white shadow-xl sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">FlipScope</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Local house flip deal analysis</h1>
            <p className="mt-4 max-w-2xl text-slate-300">
              Save opportunities, estimate rehab and financing costs, compare ARV offer rules, and produce an investor-ready summary.
            </p>
          </div>
          <Link
            href="/deals/new"
            className="inline-flex items-center justify-center rounded-full bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300"
          >
            New Deal
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Saved deals</h2>
            <p className="text-sm text-slate-500">{deals.length} opportunities in your local database</p>
          </div>
        </div>

        {deals.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-slate-950">No deals yet</h3>
            <p className="mt-2 text-slate-500">Create your first flip analysis to start comparing offers.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Property</th>
                  <th className="px-4 py-4">Asking</th>
                  <th className="px-4 py-4">ARV</th>
                  <th className="px-4 py-4">Rehab</th>
                  <th className="px-4 py-4">Profit</th>
                  <th className="px-4 py-4">ROI</th>
                  <th className="px-4 py-4">Score</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deals.map((deal) => {
                  const analysis = analyzeDeal(dealToAnalysisInput(deal));

                  return (
                    <tr key={deal.id} className="align-top">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-950">{deal.propertyAddress}</p>
                        <p className="text-slate-500">
                          {deal.city}, {deal.stateProvince}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-medium">{formatCurrency(deal.askingPrice)}</td>
                      <td className="px-4 py-4">{formatCurrency(deal.estimatedArv ?? 0)}</td>
                      <td className="px-4 py-4">{formatCurrency(analysis.rehabEstimate)}</td>
                      <td className="px-4 py-4 font-semibold">{formatCurrency(analysis.projectedNetProfit)}</td>
                      <td className="px-4 py-4">{formatPercent(analysis.roi)}</td>
                      <td className="px-4 py-4 font-semibold">{analysis.dealScore}/100</td>
                      <td className="px-4 py-4">
                        <Badge tone={recommendationTone(analysis.recommendation)}>{analysis.recommendation}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Link className="rounded-full border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50" href={`/deals/${deal.id}`}>
                            View
                          </Link>
                          <Link className="rounded-full border border-slate-200 px-3 py-1.5 font-semibold hover:bg-slate-50" href={`/deals/${deal.id}/edit`}>
                            Edit
                          </Link>
                          <DeleteDealButton dealId={deal.id} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
