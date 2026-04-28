"use client";

import { useTransition } from "react";
import { deleteDeal } from "@/app/actions";

export function DeleteDealButton({ dealId }: { dealId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm("Delete this deal? This cannot be undone.")) {
          startTransition(() => deleteDeal(dealId));
        }
      }}
      disabled={isPending}
      className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isPending ? "Deleting..." : "Delete"}
    </button>
  );
}
