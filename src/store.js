import { useState, useEffect, useCallback } from "react";

const KEY = "spruce-inventory-v1";

// Tools are tracked for total spend but aren't consumed per Bible
export const CATEGORIES = [
  { id: "Leather", unit: "sq ft" },
  { id: "Liner", unit: "sq ft" },
  { id: "Thread", unit: "spool" },
  { id: "Ribbon", unit: "yd" },
  { id: "End sheet", unit: "sheet" },
  { id: "Board / cloth", unit: "sq ft" },
  { id: "Adhesive", unit: "oz" },
  { id: "Other supply", unit: "each" },
  { id: "Tools", unit: "each" },
];
export const UNITS = ["sq ft", "yd", "ft", "in", "sheet", "spool", "oz", "g", "each"];

// ---------- unit entry: log usage in a different unit than the purchase ----------
const LEN_IN = { yd: 36, ft: 12, in: 1 }; // inches per unit
export const AREA_L_H = "in (L × H)";
export const entryOptions = (unit) => (unit in LEN_IN ? ["in", "ft", "yd"] : unit === "sq ft" ? [AREA_L_H, "sq in", "sq ft"] : [unit]);
export const defaultEntry = (item, qty = "") =>
  item.unit === "sq ft" ? { unit: AREA_L_H, qty: "", w: "", h: "" } : { unit: item.unit, qty: qty === "" ? "" : String(qty), w: "", h: "" };
const n = (s) => {
  const v = parseFloat(String(s ?? "").replace(/,/g, ""));
  return Number.isFinite(v) ? v : 0;
};
// convert what was typed into the purchase's own unit
export function entryToBase(item, e) {
  if (item.unit in LEN_IN) return (n(e.qty) * (LEN_IN[e.unit] ?? LEN_IN[item.unit])) / LEN_IN[item.unit];
  if (item.unit === "sq ft") {
    if (e.unit === AREA_L_H) return (n(e.w) * n(e.h)) / 144;
    if (e.unit === "sq in") return n(e.qty) / 144;
  }
  return n(e.qty);
}
export const isConsumable = (item) => item.category !== "Tools";

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return { items: d.items || [], bibles: d.bibles || [], lastBackup: d.lastBackup || null };
    }
  } catch {}
  return { items: [], bibles: [], lastBackup: null };
}

export function useStore() {
  const [data, setData] = useState(load);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [data]);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {}); // ask iOS not to evict our storage
  }, []);

  const upsert = useCallback((key, rec) =>
    setData((d) => {
      const list = d[key].some((r) => r.id === rec.id) ? d[key].map((r) => (r.id === rec.id ? rec : r)) : [...d[key], rec];
      return { ...d, [key]: list };
    }), []);
  const remove = useCallback((key, id) => setData((d) => ({ ...d, [key]: d[key].filter((r) => r.id !== id) })), []);
  const replaceAll = useCallback((next) => setData({ items: next.items || [], bibles: next.bibles || [], lastBackup: next.lastBackup || null }), []);
  const markBackup = useCallback(() => setData((d) => ({ ...d, lastBackup: new Date().toISOString() })), []);

  return { ...data, saveError, upsert, remove, replaceAll, markBackup };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- cost math ----------
export const unitCost = (item) => (item.qty > 0 ? item.cost / item.qty : 0);

// every use of a purchase lot across Bibles, newest first
export function usageOf(item, bibles, excludeBibleId) {
  const out = [];
  for (const b of bibles) {
    if (b.id === excludeBibleId) continue;
    for (const m of b.materials) if (m.itemId === item.id) out.push({ bible: b, qty: m.qty });
  }
  return out.sort((a, b) => (b.bible.date || "").localeCompare(a.bible.date || ""));
}
export const usedQty = (item, bibles, excludeBibleId) => usageOf(item, bibles, excludeBibleId).reduce((s, u) => s + u.qty, 0);
export const remainingQty = (item, bibles, excludeBibleId) => item.qty - usedQty(item, bibles, excludeBibleId);

export function bibleCost(bible, items) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const mats = bible.materials.reduce((s, m) => {
    const it = byId.get(m.itemId);
    return s + (it ? m.qty * unitCost(it) : 0);
  }, 0);
  return mats + (bible.extraCost || 0);
}

// ---------- backup ----------
export async function exportBackup(data) {
  const payload = JSON.stringify({ app: "spruce-leather", version: 1, exported: new Date().toISOString(), items: data.items, bibles: data.bibles }, null, 2);
  const name = `spruce-leather-backup-${new Date().toLocaleDateString("en-CA")}.json`;
  const file = new File([payload], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if (e?.name === "AbortError") return false;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

export async function readBackup(file) {
  const d = JSON.parse(await file.text());
  if (d.app !== "spruce-leather" || !Array.isArray(d.items) || !Array.isArray(d.bibles)) throw new Error("Not a Spruce Leather backup file");
  return d;
}
