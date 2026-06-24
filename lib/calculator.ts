import { getZone, getUPSZone } from "./zones";
import {
  USPS_PRIORITY_MAIL,
  USPS_GROUND_ADVANTAGE,
  USPS_DIM_DIVISOR,
  USPS_DIM_THRESHOLD_CU_IN,
  USPS_MAX_WEIGHT_LB,
} from "./rates/usps";
import {
  UPS_GROUND,
  UPS_2ND_DAY_AIR,
  UPS_DIM_DIVISOR,
  UPS_RESIDENTIAL_SURCHARGE,
  UPS_MAX_WEIGHT_LB,
} from "./rates/ups";
import {
  FEDEX_GROUND,
  FEDEX_2DAY,
  FEDEX_DIM_DIVISOR,
  FEDEX_RESIDENTIAL_SURCHARGE,
  FEDEX_MAX_WEIGHT_LB,
} from "./rates/fedex";

export interface ShipmentInput {
  originZip: string;
  destZip: string;
  weightLb: number;
  lengthIn: number;
  widthIn: number;
  heightIn: number;
  isResidential: boolean;
}

export interface RateResult {
  carrier: string;
  service: string;
  zone: number;
  actualWeightLb: number;
  dimWeightLb: number;
  billableWeightLb: number;
  baseRate: number | null;
  surcharges: Array<{ label: string; amount: number }>;
  totalRate: number | null;
  transitDays: string;
  error?: string;
}

// Interpolate rate from table for a given billable weight
function lookupRate(
  table: Record<number, Record<number, number>>,
  weightLb: number,
  zone: number
): number | null {
  const weights = Object.keys(table)
    .map(Number)
    .sort((a, b) => a - b);

  for (let i = 0; i < weights.length; i++) {
    const w = weights[i];
    if (weightLb <= w) {
      const row = table[w];
      return row[zone] ?? null;
    }
  }
  // Over max weight in table
  return null;
}

function calcDimWeight(l: number, w: number, h: number, divisor: number): number {
  return Math.ceil((l * w * h) / divisor);
}

function calcUSPSDimWeight(l: number, w: number, h: number): number {
  const volume = l * w * h;
  if (volume <= USPS_DIM_THRESHOLD_CU_IN) return 0; // no DIM below 1 cu ft
  return calcDimWeight(l, w, h, USPS_DIM_DIVISOR);
}

export function calculateRates(input: ShipmentInput): RateResult[] {
  const { originZip, destZip, weightLb, lengthIn, widthIn, heightIn, isResidential } = input;
  const results: RateResult[] = [];

  // ── USPS Priority Mail ─────────────────────────────────────────────────────
  const uspsZone = getZone(originZip, destZip);
  const uspsDimWt = calcUSPSDimWeight(lengthIn, widthIn, heightIn);
  const uspsBillable = Math.max(weightLb, uspsDimWt);
  const uspsBillableRounded = Math.ceil(uspsBillable);

  if (uspsBillableRounded > USPS_MAX_WEIGHT_LB) {
    results.push({
      carrier: "USPS", service: "Priority Mail", zone: uspsZone,
      actualWeightLb: weightLb, dimWeightLb: uspsDimWt, billableWeightLb: uspsBillableRounded,
      baseRate: null, surcharges: [], totalRate: null, transitDays: "1–3",
      error: `Exceeds USPS max weight (${USPS_MAX_WEIGHT_LB} lbs)`,
    });
  } else {
    const pmRate = lookupRate(USPS_PRIORITY_MAIL, uspsBillableRounded, uspsZone);
    results.push({
      carrier: "USPS", service: "Priority Mail", zone: uspsZone,
      actualWeightLb: weightLb, dimWeightLb: uspsDimWt, billableWeightLb: uspsBillableRounded,
      baseRate: pmRate, surcharges: [], totalRate: pmRate, transitDays: "1–3",
      error: pmRate === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  // ── USPS Ground Advantage ──────────────────────────────────────────────────
  if (uspsBillableRounded <= USPS_MAX_WEIGHT_LB) {
    const gaRate = lookupRate(USPS_GROUND_ADVANTAGE, uspsBillableRounded, uspsZone);
    results.push({
      carrier: "USPS", service: "Ground Advantage", zone: uspsZone,
      actualWeightLb: weightLb, dimWeightLb: uspsDimWt, billableWeightLb: uspsBillableRounded,
      baseRate: gaRate, surcharges: [], totalRate: gaRate, transitDays: "2–5",
      error: gaRate === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  // ── UPS Ground ─────────────────────────────────────────────────────────────
  const upsZone = getUPSZone(originZip, destZip);
  const upsDimWt = calcDimWeight(lengthIn, widthIn, heightIn, UPS_DIM_DIVISOR);
  const upsBillable = Math.ceil(Math.max(weightLb, upsDimWt));

  if (upsBillable > UPS_MAX_WEIGHT_LB) {
    results.push({
      carrier: "UPS", service: "Ground", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: upsDimWt, billableWeightLb: upsBillable,
      baseRate: null, surcharges: [], totalRate: null, transitDays: "1–5",
      error: `Exceeds UPS Ground max weight (${UPS_MAX_WEIGHT_LB} lbs)`,
    });
  } else {
    const upsBase = lookupRate(UPS_GROUND, upsBillable, upsZone);
    const surcharges: RateResult["surcharges"] = [];
    if (isResidential) surcharges.push({ label: "Residential Delivery", amount: UPS_RESIDENTIAL_SURCHARGE });
    const total = upsBase !== null ? upsBase + surcharges.reduce((s, x) => s + x.amount, 0) : null;
    results.push({
      carrier: "UPS", service: "Ground", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: upsDimWt, billableWeightLb: upsBillable,
      baseRate: upsBase, surcharges, totalRate: total, transitDays: "1–5",
      error: upsBase === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  // ── UPS 2nd Day Air ────────────────────────────────────────────────────────
  {
    const upsAirBase = lookupRate(UPS_2ND_DAY_AIR, upsBillable, upsZone);
    const surcharges: RateResult["surcharges"] = [];
    if (isResidential) surcharges.push({ label: "Residential Delivery", amount: UPS_RESIDENTIAL_SURCHARGE });
    const total = upsAirBase !== null ? upsAirBase + surcharges.reduce((s, x) => s + x.amount, 0) : null;
    results.push({
      carrier: "UPS", service: "2nd Day Air", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: upsDimWt, billableWeightLb: upsBillable,
      baseRate: upsAirBase, surcharges, totalRate: total, transitDays: "2",
      error: upsAirBase === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  // ── FedEx Ground ───────────────────────────────────────────────────────────
  const fedexDimWt = calcDimWeight(lengthIn, widthIn, heightIn, FEDEX_DIM_DIVISOR);
  const fedexBillable = Math.ceil(Math.max(weightLb, fedexDimWt));

  if (fedexBillable > FEDEX_MAX_WEIGHT_LB) {
    results.push({
      carrier: "FedEx", service: "Ground", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: fedexDimWt, billableWeightLb: fedexBillable,
      baseRate: null, surcharges: [], totalRate: null, transitDays: "1–5",
      error: `Exceeds FedEx Ground max weight (${FEDEX_MAX_WEIGHT_LB} lbs)`,
    });
  } else {
    const fxBase = lookupRate(FEDEX_GROUND, fedexBillable, upsZone);
    const surcharges: RateResult["surcharges"] = [];
    if (isResidential) surcharges.push({ label: "Residential Delivery", amount: FEDEX_RESIDENTIAL_SURCHARGE });
    const total = fxBase !== null ? fxBase + surcharges.reduce((s, x) => s + x.amount, 0) : null;
    results.push({
      carrier: "FedEx", service: "Ground", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: fedexDimWt, billableWeightLb: fedexBillable,
      baseRate: fxBase, surcharges, totalRate: total, transitDays: "1–5",
      error: fxBase === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  // ── FedEx 2Day ─────────────────────────────────────────────────────────────
  {
    const fxAirBase = lookupRate(FEDEX_2DAY, fedexBillable, upsZone);
    const surcharges: RateResult["surcharges"] = [];
    if (isResidential) surcharges.push({ label: "Residential Delivery", amount: FEDEX_RESIDENTIAL_SURCHARGE });
    const total = fxAirBase !== null ? fxAirBase + surcharges.reduce((s, x) => s + x.amount, 0) : null;
    results.push({
      carrier: "FedEx", service: "2Day", zone: upsZone,
      actualWeightLb: weightLb, dimWeightLb: fedexDimWt, billableWeightLb: fedexBillable,
      baseRate: fxAirBase, surcharges, totalRate: total, transitDays: "2",
      error: fxAirBase === null ? "Rate not available for this zone/weight" : undefined,
    });
  }

  return results.sort((a, b) => {
    if (a.totalRate === null && b.totalRate === null) return 0;
    if (a.totalRate === null) return 1;
    if (b.totalRate === null) return -1;
    return a.totalRate - b.totalRate;
  });
}
