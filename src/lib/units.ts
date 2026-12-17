import type { Units } from "./types";

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;

export const weightUnit = (u: Units) => (u === "metric" ? "kg" : "lb");
export const lengthUnit = (u: Units) => (u === "metric" ? "cm" : "in");
export const toDisplayWeight = (kg: number, u: Units) => (u === "metric" ? kg : kg / KG_PER_LB);
export const fromDisplayWeight = (v: number, u: Units) => (u === "metric" ? v : v * KG_PER_LB);
export const toDisplayLength = (cm: number, u: Units) => (u === "metric" ? cm : cm / CM_PER_IN);
export const fromDisplayLength = (v: number, u: Units) => (u === "metric" ? v : v * CM_PER_IN);
export const fmtWeight = (kg: number | null, u: Units) =>
  kg === null ? "–" : `${toDisplayWeight(kg, u).toFixed(1)} ${weightUnit(u)}`;
export const fmtChange = (kg: number | null, u: Units) =>
  kg === null ? "–" : `${kg > 0.05 ? "+" : kg < -0.05 ? "−" : ""}${Math.abs(toDisplayWeight(kg, u)).toFixed(1)} ${weightUnit(u)}`;
