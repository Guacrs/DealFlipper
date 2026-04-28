import { notFound } from "next/navigation";
import Link from "next/link";
import { updateDeal } from "@/app/actions";
import { DealForm } from "@/components/DealForm";
import { getDeal } from "@/lib/deals";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditDealPage({ params }: PageProps) {
  const { id } = await params;
  const deal = await getDeal(id);

  if (!deal) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href={`/deals/${deal.id}`} className="text-sm font-semibold text-slate-500 hover:text-slate-900">
        Back to analysis
      </Link>
      <div className="mb-6 mt-3">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">Edit deal</h1>
        <p className="mt-2 text-slate-600">Update assumptions and recalculate FlipScope analysis instantly.</p>
      </div>
      <DealForm deal={deal} action={updateDeal.bind(null, deal.id)} submitLabel="Save changes" />
    </main>
  );
}
