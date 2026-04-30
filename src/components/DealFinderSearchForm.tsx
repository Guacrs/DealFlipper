"use client";

import { useSearchParams } from "next/navigation";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const labelClass = "text-sm font-semibold text-slate-700";

type Defaults = {
  city: string;
  region: string;
  country: "US" | "CA";
  maxPrice: string;
  propertyType: string;
  limit: string;
  mode: "strict" | "relaxed";
  listingProvider: "mock" | "mock_zillow" | "rentcast" | "apify" | "octoparse_csv";
  arvProvider: "mock" | "rentcast";
};

export function DealFinderSearchForm({ defaults }: { defaults: Defaults }) {
  const params = useSearchParams();
  const hasSearch = Boolean(params.get("city")?.trim() && params.get("region")?.trim());

  return (
    <form method="get" action="/deal-finder" className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
      <label className={labelClass}>
        City
        <input className={inputClass} name="city" required defaultValue={defaults.city} placeholder="Cleveland" />
      </label>
      <label className={labelClass}>
        State / province
        <input className={inputClass} name="region" required defaultValue={defaults.region} placeholder="OH" />
      </label>
      <label className={labelClass}>
        Country
        <select className={inputClass} name="country" defaultValue={defaults.country}>
          <option value="US">United States</option>
          <option value="CA">Canada</option>
        </select>
      </label>
      <label className={labelClass}>
        Max price
        <input className={inputClass} name="maxPrice" type="number" min={0} defaultValue={defaults.maxPrice} placeholder="500000" />
      </label>
      <label className={labelClass}>
        Property type
        <select className={inputClass} name="propertyType" defaultValue={defaults.propertyType}>
          <option value="all">All types</option>
          <option value="single_family">Single family</option>
          <option value="condo">Condo</option>
        </select>
      </label>
      <label className={labelClass}>
        Result limit
        <input className={inputClass} name="limit" type="number" min={1} max={50} defaultValue={defaults.limit} />
      </label>
      <label className={labelClass}>
        Mode
        <select className={inputClass} name="mode" defaultValue={defaults.mode}>
          <option value="strict">Strict (likely deals only)</option>
          <option value="relaxed">Relaxed (include borderline)</option>
        </select>
      </label>
      <label className={labelClass}>
        Listings
        <select className={inputClass} name="listingProvider" defaultValue={defaults.listingProvider}>
          <option value="mock">mock (all)</option>
          <option value="mock_zillow">mock_zillow</option>
          <option value="rentcast">rentcast</option>
          <option value="apify">apify</option>
          <option value="octoparse_csv">octoparse_csv</option>
        </select>
      </label>
      <label className={labelClass}>
        ARV
        <select className={inputClass} name="arvProvider" defaultValue={defaults.arvProvider}>
          <option value="mock">mock</option>
          <option value="rentcast">rentcast</option>
        </select>
      </label>
      <div className="flex items-end md:col-span-2 lg:col-span-6">
        <button
          type="submit"
          className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          {hasSearch ? "Refresh search" : "Search listings"}
        </button>
      </div>
    </form>
  );
}
