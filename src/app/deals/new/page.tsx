import Link from "next/link";
import { createDeal } from "@/app/actions";
import { DealForm } from "@/components/DealForm";

export default function NewDealPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
        Back to dashboard
      </Link>
      <div className="mb-6 mt-3">
        <h1 className="text-3xl font-bold tracking-tight text-slate-950">New deal</h1>
        <p className="mt-2 text-slate-600">Capture normalized property data, pipeline status, and deal assumptions for underwriting.</p>
      </div>
      <DealForm action={createDeal} submitLabel="Create deal" />
    </main>
  );
}
