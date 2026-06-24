"use client";

import { useState } from "react";
import { calculateRates, RateResult, ShipmentInput } from "@/lib/calculator";
import { Package, AlertCircle, TrendingDown, Zap } from "lucide-react";

const CARRIER_COLORS: Record<string, string> = {
  USPS: "bg-blue-600",
  UPS: "bg-amber-600",
  FedEx: "bg-purple-600",
};

const CARRIER_LIGHT: Record<string, string> = {
  USPS: "bg-blue-50 border-blue-200 text-blue-800",
  UPS: "bg-amber-50 border-amber-200 text-amber-800",
  FedEx: "bg-purple-50 border-purple-200 text-purple-800",
};

function fmt(n: number | null) {
  if (n === null) return "—";
  return `$${n.toFixed(2)}`;
}

export default function Home() {
  const [form, setForm] = useState<ShipmentInput>({
    originZip: "",
    destZip: "",
    weightLb: 1,
    lengthIn: 12,
    widthIn: 9,
    heightIn: 6,
    isResidential: true,
  });
  const [results, setResults] = useState<RateResult[] | null>(null);
  const [error, setError] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({
      ...f,
      [name]: type === "checkbox" ? checked : type === "number" ? parseFloat(value) || 0 : value,
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{5}$/.test(form.originZip) || !/^\d{5}$/.test(form.destZip)) {
      setError("Please enter valid 5-digit ZIP codes.");
      return;
    }
    if (form.weightLb <= 0) {
      setError("Weight must be greater than 0.");
      return;
    }
    setResults(calculateRates(form));
  }

  const cheapest = results?.find((r) => r.totalRate !== null);
  const fastest = results
    ?.filter((r) => r.totalRate !== null)
    .find((r) => r.transitDays === "2");

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-5xl px-4 py-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white border border-gray-200 px-4 py-1.5 text-sm text-gray-500 mb-4">
            <Package className="h-4 w-4" />
            Parcel Rate Comparator
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900">
            Compare Carrier Rates
          </h1>
          <p className="mt-3 text-gray-500 max-w-xl mx-auto">
            Retail rates for USPS, UPS, and FedEx — including DIM weight calculation and
            residential surcharges. Approximate 2025 published retail prices.
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8"
        >
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origin ZIP</label>
              <input
                name="originZip"
                value={form.originZip}
                onChange={handleChange}
                placeholder="e.g. 90210"
                maxLength={5}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destination ZIP</label>
              <input
                name="destZip"
                value={form.destZip}
                onChange={handleChange}
                placeholder="e.g. 10001"
                maxLength={5}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (lbs)</label>
              <input
                type="number"
                name="weightLb"
                value={form.weightLb}
                min={0.1}
                step={0.1}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Length (in)</label>
              <input
                type="number"
                name="lengthIn"
                value={form.lengthIn}
                min={1}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Width (in)</label>
              <input
                type="number"
                name="widthIn"
                value={form.widthIn}
                min={1}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (in)</label>
              <input
                type="number"
                name="heightIn"
                value={form.heightIn}
                min={1}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <input
              type="checkbox"
              id="isResidential"
              name="isResidential"
              checked={form.isResidential}
              onChange={handleChange}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="isResidential" className="text-sm text-gray-700">
              Residential delivery (adds UPS/FedEx residential surcharge)
            </label>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            className="mt-6 w-full rounded-lg bg-gray-900 text-white py-2.5 text-sm font-semibold hover:bg-gray-700 transition-colors"
          >
            Compare Rates
          </button>
        </form>

        {/* Results */}
        {results && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
              {cheapest && (
                <div className="flex items-center gap-3 rounded-xl bg-green-50 border border-green-200 p-4">
                  <TrendingDown className="h-5 w-5 text-green-600 shrink-0" />
                  <div>
                    <p className="text-xs text-green-700 font-medium uppercase tracking-wide">Cheapest</p>
                    <p className="font-semibold text-green-900">
                      {cheapest.carrier} {cheapest.service} — {fmt(cheapest.totalRate)}
                    </p>
                  </div>
                </div>
              )}
              {fastest && (
                <div className="flex items-center gap-3 rounded-xl bg-blue-50 border border-blue-200 p-4">
                  <Zap className="h-5 w-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-xs text-blue-700 font-medium uppercase tracking-wide">Fastest (2-day)</p>
                    <p className="font-semibold text-blue-900">
                      {fastest.carrier} {fastest.service} — {fmt(fastest.totalRate)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((r, i) => (
                <div
                  key={i}
                  className={`rounded-xl border bg-white shadow-sm overflow-hidden ${
                    r === cheapest ? "ring-2 ring-green-400" : ""
                  }`}
                >
                  <div
                    className={`flex items-center justify-between px-4 py-3 text-white text-sm font-semibold ${
                      CARRIER_COLORS[r.carrier] ?? "bg-gray-600"
                    }`}
                  >
                    <span>{r.carrier} — {r.service}</span>
                    <span className="text-lg font-bold">{fmt(r.totalRate)}</span>
                  </div>

                  {r.error ? (
                    <div className="px-4 py-3 text-sm text-red-600 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {r.error}
                    </div>
                  ) : (
                    <div className="px-4 py-3 space-y-2 text-sm">
                      <div className="flex justify-between text-gray-500">
                        <span>Zone</span>
                        <span className="font-medium text-gray-900">{r.zone}</span>
                      </div>
                      <div className="flex justify-between text-gray-500">
                        <span>Actual weight</span>
                        <span className="font-medium text-gray-900">{r.actualWeightLb} lbs</span>
                      </div>
                      <div className="flex justify-between text-gray-500">
                        <span>DIM weight</span>
                        <span className="font-medium text-gray-900">
                          {r.dimWeightLb > 0 ? `${r.dimWeightLb} lbs` : "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between text-gray-500 border-t border-gray-100 pt-2">
                        <span>Billable weight</span>
                        <span className="font-semibold text-gray-900">{r.billableWeightLb} lbs</span>
                      </div>
                      <div className="flex justify-between text-gray-500">
                        <span>Base rate</span>
                        <span className="font-medium text-gray-900">{fmt(r.baseRate)}</span>
                      </div>
                      {r.surcharges.map((s, j) => (
                        <div key={j} className="flex justify-between text-gray-500">
                          <span>{s.label}</span>
                          <span className="font-medium text-gray-900">{fmt(s.amount)}</span>
                        </div>
                      ))}
                      <div className={`flex justify-between rounded-lg px-2 py-1.5 border mt-1 ${CARRIER_LIGHT[r.carrier] ?? ""}`}>
                        <span className="font-semibold">Total</span>
                        <span className="font-bold">{fmt(r.totalRate)}</span>
                      </div>
                      <div className="text-xs text-gray-400 pt-1">Est. transit: {r.transitDays} business days</div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-400 text-center pt-4">
              Approximate 2025 retail list prices. Negotiated rates, fuel surcharges, and peak
              surcharges not included. Zone lookup is region-based — use carrier zone locators for
              exact zones.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
