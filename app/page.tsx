"use client";

import { useState } from "react";
import { calculateRates, RateResult, ShipmentInput } from "@/lib/calculator";
import { Package, AlertCircle, TrendingDown, Zap, ChevronRight } from "lucide-react";

const CARRIER_HEADER: Record<string, string> = {
  USPS: "from-blue-700 to-blue-600",
  UPS:  "from-amber-700 to-amber-600",
  FedEx:"from-purple-700 to-purple-600",
};

const CARRIER_BADGE: Record<string, string> = {
  USPS: "bg-blue-100 text-blue-800 ring-blue-200",
  UPS:  "bg-amber-100 text-amber-800 ring-amber-200",
  FedEx:"bg-purple-100 text-purple-800 ring-purple-200",
};

const CARRIER_ROW: Record<string, string> = {
  USPS: "bg-blue-50 border-blue-100 text-blue-900",
  UPS:  "bg-amber-50 border-amber-100 text-amber-900",
  FedEx:"bg-purple-50 border-purple-100 text-purple-900",
};

function fmt(n: number | null) {
  if (n === null) return "—";
  return `$${n.toFixed(2)}`;
}

function Field({
  label, name, value, onChange, type = "text", placeholder = "", min, step, maxLength,
}: {
  label: string; name: string; value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string; placeholder?: string; min?: number; step?: number; maxLength?: number;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <input
        name={name} value={value} onChange={onChange} type={type}
        placeholder={placeholder} min={min} step={step} maxLength={maxLength}
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
      />
    </div>
  );
}

export default function Home() {
  const [form, setForm] = useState<ShipmentInput>({
    originZip: "", destZip: "", weightLb: 1,
    lengthIn: 12, widthIn: 9, heightIn: 6, isResidential: true,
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
      setError("Enter valid 5-digit ZIP codes for both origin and destination.");
      return;
    }
    if (form.weightLb <= 0) { setError("Weight must be greater than 0."); return; }
    setResults(calculateRates(form));
  }

  const cheapest = results?.find((r) => r.totalRate !== null);
  const fastest2Day = results?.filter((r) => r.totalRate !== null).find((r) => r.transitDays === "2");

  return (
    <div className="min-h-screen bg-slate-50 font-sans">

      {/* ── Hero header ───────────────────────────────────────────────── */}
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {["USPS", "UPS", "FedEx"].map((c) => (
              <span key={c} className={`text-xs font-bold px-2.5 py-1 rounded-full ring-1 ${CARRIER_BADGE[c]}`}>
                {c}
              </span>
            ))}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Parcel Rate Comparator
          </h1>
          <p className="mt-2 text-slate-400 max-w-lg text-sm sm:text-base">
            Compare 2025 retail shipping rates across carriers — DIM weight, zone, and
            residential surcharges all calculated automatically.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">

        {/* ── Input form ────────────────────────────────────────────────── */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8"
        >
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-5">
            Shipment details
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Origin ZIP" name="originZip" value={form.originZip}
              onChange={handleChange} placeholder="e.g. 90210" maxLength={5} />
            <Field label="Destination ZIP" name="destZip" value={form.destZip}
              onChange={handleChange} placeholder="e.g. 10001" maxLength={5} />
            <Field label="Weight (lbs)" name="weightLb" value={form.weightLb}
              onChange={handleChange} type="number" min={0.1} step={0.1} />
            <Field label="Length (in)" name="lengthIn" value={form.lengthIn}
              onChange={handleChange} type="number" min={1} />
            <Field label="Width (in)" name="widthIn" value={form.widthIn}
              onChange={handleChange} type="number" min={1} />
            <Field label="Height (in)" name="heightIn" value={form.heightIn}
              onChange={handleChange} type="number" min={1} />
          </div>

          <label className="mt-5 flex items-center gap-3 cursor-pointer select-none w-fit">
            <input type="checkbox" name="isResidential" checked={form.isResidential}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900" />
            <span className="text-sm text-slate-600">
              Residential delivery
              <span className="text-slate-400 ml-1">(adds UPS/FedEx residential surcharge)</span>
            </span>
          </label>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}

          <button type="submit"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 text-white px-6 py-2.5 text-sm font-semibold hover:bg-slate-700 active:bg-slate-800 transition-colors">
            Compare Rates <ChevronRight className="h-4 w-4" />
          </button>
        </form>

        {/* ── Results ───────────────────────────────────────────────────── */}
        {results && (
          <div className="space-y-6">

            {/* Summary pills */}
            <div className="flex flex-wrap gap-3">
              {cheapest && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                  <TrendingDown className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Cheapest</p>
                    <p className="text-sm font-semibold text-emerald-900">
                      {cheapest.carrier} {cheapest.service} — {fmt(cheapest.totalRate)}
                    </p>
                  </div>
                </div>
              )}
              {fastest2Day && (
                <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-4 py-3">
                  <Zap className="h-4 w-4 text-sky-600" />
                  <div>
                    <p className="text-[10px] font-bold text-sky-600 uppercase tracking-widest">Fastest (2-day)</p>
                    <p className="text-sm font-semibold text-sky-900">
                      {fastest2Day.carrier} {fastest2Day.service} — {fmt(fastest2Day.totalRate)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Rate cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((r, i) => (
                <div key={i}
                  className={`rounded-xl overflow-hidden border shadow-sm ${
                    r === cheapest ? "ring-2 ring-emerald-400" : "border-slate-200"
                  }`}>

                  {/* Card header */}
                  <div className={`bg-gradient-to-r ${CARRIER_HEADER[r.carrier] ?? "from-slate-700 to-slate-600"} px-4 py-3 flex items-center justify-between`}>
                    <div>
                      <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">{r.carrier}</p>
                      <p className="text-sm font-semibold text-white">{r.service}</p>
                    </div>
                    <p className="text-2xl font-bold text-white">{fmt(r.totalRate)}</p>
                  </div>

                  {r.error ? (
                    <div className="px-4 py-3 flex items-center gap-2 text-sm text-red-600 bg-red-50">
                      <AlertCircle className="h-4 w-4 shrink-0" /> {r.error}
                    </div>
                  ) : (
                    <div className="bg-white px-4 py-3 space-y-1.5 text-sm">
                      {[
                        ["Zone", String(r.zone)],
                        ["Actual weight", `${r.actualWeightLb} lbs`],
                        ["DIM weight", r.dimWeightLb > 0 ? `${r.dimWeightLb} lbs` : "N/A"],
                        ["Billable weight", `${r.billableWeightLb} lbs`],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between text-slate-500">
                          <span>{k}</span>
                          <span className="font-medium text-slate-900">{v}</span>
                        </div>
                      ))}
                      <div className="border-t border-slate-100 pt-1.5 flex justify-between text-slate-500">
                        <span>Base rate</span>
                        <span className="font-medium text-slate-900">{fmt(r.baseRate)}</span>
                      </div>
                      {r.surcharges.map((s, j) => (
                        <div key={j} className="flex justify-between text-slate-500">
                          <span>{s.label}</span>
                          <span className="font-medium text-slate-900">{fmt(s.amount)}</span>
                        </div>
                      ))}
                      <div className={`flex justify-between rounded-lg px-3 py-1.5 mt-1 border font-semibold ${CARRIER_ROW[r.carrier] ?? ""}`}>
                        <span>Total</span>
                        <span>{fmt(r.totalRate)}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">Est. transit: {r.transitDays} business days</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-400 text-center pt-2">
              Approximate 2025 retail list prices. Negotiated rates, fuel surcharges, and peak
              surcharges are not included. Zone lookup is region-based — use carrier zone
              locators for exact zones. Verify before use.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
