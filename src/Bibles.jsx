import React, { useState } from "react";
import { C, mono, money, qtyFmt, today, fmtDate, inputStyle, Field, Btn, Stat, Card, Header, Sheet } from "./ui.jsx";
import { isConsumable, newId, unitCost, remainingQty, bibleCost, entryOptions, defaultEntry, entryToBase, AREA_L_H } from "./store.js";

const num = (s) => {
  const n = parseFloat(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

function BibleForm({ initial, store, onClose }) {
  const isNew = !store.bibles.some((b) => b.id === initial.id);
  const [f, setF] = useState({
    ...initial,
    price: initial.price ? String(initial.price) : "",
    extra: initial.extraCost ? String(initial.extraCost) : "",
    materials: initial.materials.map((m) => {
      const it = store.items.find((i) => i.id === m.itemId);
      return { itemId: m.itemId, w: "", h: "", ...(m.entry || (it ? defaultEntry(it, m.qty) : { unit: "", qty: String(m.qty) })) };
    }),
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const byId = new Map(store.items.map((i) => [i.id, i]));
  const choices = store.items.filter(isConsumable);
  const rowBase = (m) => (byId.get(m.itemId) ? entryToBase(byId.get(m.itemId), m) : 0);
  // stock left excluding this Bible's saved usage, minus the other rows in this draft
  const leftFor = (itemId, rowIdx) => {
    const it = byId.get(itemId);
    if (!it) return 0;
    const other = f.materials.reduce((s, m, i) => (i !== rowIdx && m.itemId === itemId ? s + rowBase(m) : s), 0);
    return remainingQty(it, store.bibles, initial.id) - other;
  };
  const setRow = (i, patch) => setF({ ...f, materials: f.materials.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  const draft = { materials: f.materials.filter((m) => m.itemId).map((m) => ({ itemId: m.itemId, qty: rowBase(m), entry: { unit: m.unit, qty: m.qty, w: m.w, h: m.h } })), extraCost: num(f.extra) };
  const cost = bibleCost(draft, store.items);
  const price = num(f.price);

  function save() {
    if (!f.name.trim()) return alert("Give this Bible a name (customer or title).");
    const over = f.materials.findIndex((m, i) => m.itemId && rowBase(m) > leftFor(m.itemId, i) + 1e-9);
    if (over >= 0) {
      const it = byId.get(f.materials[over].itemId);
      if (!confirm(`${it.name}: you're using more than is left in stock (${qtyFmt(Math.max(leftFor(it.id, over), 0))} ${it.unit}). Save anyway?`)) return;
    }
    store.upsert("bibles", {
      id: f.id, name: f.name.trim(), date: f.date, translation: f.translation.trim(), notes: f.notes.trim(),
      price, extraCost: draft.extraCost, materials: draft.materials.filter((m) => m.qty > 0),
    });
    onClose();
  }
  function del() {
    if (confirm(`Delete "${f.name}"? Its materials go back into stock.`)) { store.remove("bibles", f.id); onClose(); }
  }

  return (
    <Sheet title={isNew ? "New Bible" : "Bible"} onClose={onClose} onSave={save}>
      <Field label="Name / customer"><input style={inputStyle} value={f.name} onChange={set("name")} placeholder="e.g. Mark's ESV" /></Field>
      <div style={{ display: "flex", gap: 10 }}>
        <Field label="Date" style={{ flex: 1 }}><input type="date" style={inputStyle} value={f.date} onChange={set("date")} /></Field>
        <Field label="Translation" style={{ flex: 1 }}><input style={inputStyle} value={f.translation} onChange={set("translation")} placeholder="ESV, KJV…" /></Field>
      </div>

      <div style={{ ...mono, fontSize: 10, letterSpacing: "0.1em", color: C.dim, margin: "6px 0 8px" }}>MATERIALS USED</div>
      {f.materials.map((m, i) => {
        const it = byId.get(m.itemId);
        return (
          <Card key={i} style={{ padding: 10 }}>
            <select style={inputStyle} value={m.itemId} onChange={(e) => { const nit = byId.get(e.target.value); setRow(i, { itemId: e.target.value, ...(nit ? defaultEntry(nit) : {}) }); }}>
              <option value="">Choose material…</option>
              {choices.map((c) => {
                const left = remainingQty(c, store.bibles, initial.id);
                return <option key={c.id} value={c.id} disabled={left <= 0 && c.id !== m.itemId}>{c.name} ({c.category}, {qtyFmt(left)} {c.unit} left)</option>;
              })}
            </select>
            {it && (
              <div style={{ marginTop: 8 }}>
                {entryOptions(it.unit).length > 1 && (
                  <select style={{ ...inputStyle, marginBottom: 8 }} value={m.unit} onChange={(e) => setRow(i, { unit: e.target.value })}>
                    {entryOptions(it.unit).map((u) => <option key={u} value={u}>{u === AREA_L_H ? "Enter as length × height (inches)" : `Enter in ${u}`}</option>)}
                  </select>
                )}
                {m.unit === AREA_L_H ? (
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input inputMode="decimal" style={{ ...inputStyle, flex: 1 }} value={m.w} onChange={(e) => setRow(i, { w: e.target.value })} placeholder="length in" />
                    <span style={{ color: C.dim }}>×</span>
                    <input inputMode="decimal" style={{ ...inputStyle, flex: 1 }} value={m.h} onChange={(e) => setRow(i, { h: e.target.value })} placeholder="height in" />
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input inputMode="decimal" style={{ ...inputStyle, flex: 1 }} value={m.qty} onChange={(e) => setRow(i, { qty: e.target.value })} placeholder="0" />
                    <span style={{ ...mono, fontSize: 12, color: C.dim }}>{m.unit}</span>
                  </div>
                )}
                <div style={{ ...mono, fontSize: 12, color: C.gold, marginTop: 8, display: "flex", justifyContent: "space-between" }}>
                  <span>{m.unit !== it.unit ? `= ${qtyFmt(rowBase(m))} ${it.unit}` : ""}</span>
                  <span>{money(rowBase(m) * unitCost(it))}</span>
                </div>
              </div>
            )}
            <button onClick={() => setF({ ...f, materials: f.materials.filter((_, j) => j !== i) })} style={{ ...mono, fontSize: 11, color: C.faint, marginTop: 8 }}>remove</button>
          </Card>
        );
      })}
      <Btn kind="ghost" onClick={() => setF({ ...f, materials: [...f.materials, { itemId: "", qty: "" }] })}>+ Add material</Btn>
      {choices.length === 0 && <div style={{ fontSize: 12, color: C.faint, marginTop: 8 }}>Add purchases in the Stock tab first.</div>}

      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Field label="Other costs" hint="Hardware, shipping, gilding…" style={{ flex: 1 }}><input inputMode="decimal" style={inputStyle} value={f.extra} onChange={set("extra")} placeholder="0.00" /></Field>
        <Field label="Sale price" hint="Optional" style={{ flex: 1 }}><input inputMode="decimal" style={inputStyle} value={f.price} onChange={set("price")} placeholder="0.00" /></Field>
      </div>
      <Card>
        <div style={{ display: "flex", gap: 10 }}>
          <Stat label="Cost" value={money(cost)} />
          {price > 0 && <Stat label="Profit" value={money(price - cost)} sub={`${Math.round(((price - cost) / price) * 100)}% margin`} />}
        </div>
      </Card>
      <Field label="Notes"><textarea style={{ ...inputStyle, minHeight: 70 }} value={f.notes} onChange={set("notes")} /></Field>
      {!isNew && <Btn danger kind="ghost" onClick={del}>Delete Bible</Btn>}
    </Sheet>
  );
}

export default function Bibles({ store }) {
  const [editing, setEditing] = useState(null);
  const list = [...store.bibles].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const costs = list.map((b) => bibleCost(b, store.items));
  const n = list.length;
  const avg = n ? costs.reduce((s, c) => s + c, 0) / n : 0;
  const sold = list.filter((b) => b.price > 0);
  const profit = sold.reduce((s, b) => s + b.price - bibleCost(b, store.items), 0);
  const blank = () => ({ id: newId(), name: "", date: today(), translation: "", notes: "", price: 0, extraCost: 0, materials: [] });

  return (
    <div>
      <Header kicker="SPRUCE LEATHER CO. · BUILDS" title="Bibles" right={<Btn onClick={() => setEditing(blank())}>+ New</Btn>} />
      <Card><div style={{ display: "flex", gap: 10 }}>
        <Stat label="Rebound" value={n} />
        <Stat label="Avg cost" value={money(avg)} sub="per Bible" />
        <Stat label="Profit" value={money(profit)} sub={`${sold.length} priced`} />
      </div></Card>

      {n === 0 && <div style={{ color: C.faint, fontSize: 13, textAlign: "center", padding: "30px 10px" }}>No Bibles logged yet. Log one to deduct materials from stock and see its cost.</div>}
      {list.map((b, i) => (
        <Card key={b.id} onClick={() => setEditing(b)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: C.text, fontSize: 15 }} className="truncate">{b.name}</div>
              <div style={{ ...mono, fontSize: 10, color: C.faint }}>{fmtDate(b.date)}{b.translation ? ` · ${b.translation}` : ""} · {b.materials.length} material{b.materials.length === 1 ? "" : "s"}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ ...mono, fontSize: 14, color: C.text }}>{money(costs[i])}</div>
              {b.price > 0 && <div style={{ ...mono, fontSize: 10, color: b.price - costs[i] >= 0 ? C.good : C.bad }}>{money(b.price - costs[i])} profit</div>}
            </div>
          </div>
        </Card>
      ))}
      {editing && <BibleForm key={editing.id} initial={editing} store={store} onClose={() => setEditing(null)} />}
    </div>
  );
}
