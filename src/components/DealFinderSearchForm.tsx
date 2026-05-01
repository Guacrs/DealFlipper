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
  listingProviders: string;
  arvProvider: "mock" | "rentcast" | "";
  boundsNorth?: string;
  boundsSouth?: string;
  boundsEast?: string;
  boundsWest?: string;
  centerLat?: string;
  centerLng?: string;
  radiusMiles?: string;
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
        Listings providers
        <select className={inputClass} name="listingProviders" defaultValue={defaults.listingProviders}>
          <option value="">Server default (LISTING_PROVIDER / LISTING_PROVIDERS)</option>
          <option value="composite">Composite (exactly LISTING_PROVIDERS)</option>
          <option value="mock">mock</option>
          <option value="mock_zillow">mock_zillow</option>
          <option value="rentcast">rentcast</option>
          <option value="apify">apify</option>
          <option value="octoparse_csv">octoparse_csv</option>
          <option value="hud">hud</option>
          <option value="homepath">homepath</option>
          <option value="homesteps">homesteps</option>
          <option value="county_auction">county_auction</option>
          <option value="rentcast+octoparse_csv">rentcast + octoparse_csv</option>
          <option value="rentcast+mock">rentcast + mock</option>
          <option value="mock+hud+homepath+homesteps">mock + hud + homepath + homesteps</option>
        </select>
      </label>
      <label className={labelClass}>
        ARV
        <select className={inputClass} name="arvProvider" defaultValue={defaults.arvProvider}>
          <option value="">Server default</option>
          <option value="mock">mock</option>
          <option value="rentcast">rentcast</option>
        </select>
      </label>

      <p className="text-xs leading-relaxed text-slate-500 md:col-span-2 lg:col-span-6">
        Optional bounding box / radius (CSV and mock inventories post-filter rows that have latitude/longitude; RentCast only post-filters.)
      </p>
      <label className={labelClass}>
        Bounds N
        <input className={inputClass} name="boundsNorth" type="number" step="any" defaultValue={defaults.boundsNorth ?? ""} placeholder="40.81" />
      </label>
      <label className={labelClass}>
        Bounds S
        <input className={inputClass} name="boundsSouth" type="number" step="any" defaultValue={defaults.boundsSouth ?? ""} placeholder="40.61" />
      </label>
      <label className={labelClass}>
        Bounds E
        <input className={inputClass} name="boundsEast" type="number" step="any" defaultValue={defaults.boundsEast ?? ""} placeholder="-73.77" />
      </label>
      <label className={labelClass}>
        Bounds W
        <input className={inputClass} name="boundsWest" type="number" step="any" defaultValue={defaults.boundsWest ?? ""} placeholder="-74.16" />
      </label>
      <label className={labelClass}>
        Center lat
        <input className={inputClass} name="centerLat" type="number" step="any" defaultValue={defaults.centerLat ?? ""} />
      </label>
      <label className={labelClass}>
        Center lng
        <input className={inputClass} name="centerLng" type="number" step="any" defaultValue={defaults.centerLng ?? ""} />
      </label>
      <label className={labelClass}>
        Radius (mi)
        <input className={inputClass} name="radiusMiles" type="number" step="any" min={0} defaultValue={defaults.radiusMiles ?? ""} />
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
