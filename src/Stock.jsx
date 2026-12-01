import React, { useState, useMemo, useRef } from "react";
import CloudBackup from "./Cloud.jsx";
import { C, mono, serif, money, qtyFmt, today, fmtDate, inputStyle, Field, Btn, Chip, Stat, Card, Header, Sheet } from "./ui.jsx";
import { CATEGORIES, UNITS, isConsumable, newId, unitCost, usageOf, usedQty, remainingQty, exportBackup, readBackup } from "./store.js";

const num = (s) => {
  const n = parseFloat(String(s).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

function ItemForm({ initial, store, onClose, onRebuy }) {
  const isNew = !store.items.some((i) => i.id === initial.id);
  const [f, setF] = useState({
    ...initial,
    qty: initial.qty ? String(initial.qty) : "",
    cost: initial.cost ? String(initial.cost) : "",
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const used = isNew ? 0 : usedQty(initial, store.bibles);
  const uses = isNew ? [] : usageOf(initial, store.bibles);
  const qty = num(f.qty), cost = num(f.cost);
  const perUnit = qty > 0 ? cost / qty : 0;
  const consumable = isConsumable(f);

  function save() {
    if (!f.name.trim()) return alert("Give it a name.");
    if (qty <= 0) return alert("Enter the quantity you bought.");
    if (qty < used) return alert(`${qtyFmt(used)} ${f.unit} is already logged against this purchase — quantity can't go below that.`);
    store.upsert("items", { id: f.id, category: f.category, name: f.name.trim(), color: f.color || "", supplier: f.supplier.trim(), date: f.date, qty, unit: f.unit, cost, notes: f.notes.trim() });
    onClose();
  }
  function del() {
    if (uses.length) return alert(`Used in ${new Set(uses.map((u) => u.bible.id)).size} Bible(s). Remove it from those first.`);
    if (confirm(`Delete "${f.name}"?`)) { store.remove("items", f.id); onClose(); }
  }

  // yield stats
  const nBibles = new Set(uses.map((u) => u.bible.id)).size;
  const avg = nBibles ? used / nBibles : 0;
  const left = qty - used;
  const estLeft = avg > 0 ? Math.floor(left / avg) : null;

  return (
    <Sheet title={isNew ? "Add purchase" : "Purchase"} onClose={onClose} onSave={save}>
      <Field label="Category">
        <select style={inputStyle} value={f.category} onChange={(e) => { const c = CATEGORIES.find((x) => x.id === e.target.value); setF({ ...f, category: c.id, unit: isNew ? c.unit : f.unit }); }}>
          {CATEGORIES.map((c) => <option key={c.id}>{c.id}</option>)}
        </select>
      </Field>
      <Field label="Name"><input style={inputStyle} value={f.name} onChange={set("name")} placeholder="e.g. Oxblood goatskin" /></Field>
      <div style={{ display: "flex", gap: 10 }}>
        <Field label="Supplier" style={{ flex: 1 }}><input style={inputStyle} value={f.supplier} onChange={set("supplier")} /></Field>
        <Field label="Bought" style={{ flex: 1 }}><input type="date" style={inputStyle} value={f.date} onChange={set("date")} /></Field>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <Field label="Quantity" style={{ flex: 1 }}><input inputMode="decimal" style={inputStyle} value={f.qty} onChange={set("qty")} placeholder="0" /></Field>
        <Field label="Unit" style={{ flex: 1 }}>
          <select style={inputStyle} value={f.unit} onChange={set("unit")}>
            {[...new Set([...UNITS, f.unit])].map((u) => <option key={u}>{u}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Total cost" hint="Include shipping and tax so cost per Bible is real.">
        <input inputMode="decimal" style={inputStyle} value={f.cost} onChange={set("cost")} placeholder="0.00" />
      </Field>
      {qty > 0 && <div style={{ ...mono, fontSize: 12, color: C.gold, margin: "-6px 0 14px" }}>{money(perUnit)} per {f.unit}</div>}
      <Field label="Color (optional)">
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <input type="color" value={f.color || "#7A5230"} onChange={set("color")} style={{ width: 44, height: 44, background: "none", border: "none", padding: 0 }} />
          <span style={{ ...mono, fontSize: 11, color: C.dim }}>{f.color ? f.color.toUpperCase() : "none"}</span>
          {f.color && <button onClick={() => setF({ ...f, color: "" })} style={{ ...mono, fontSize: 11, color: C.faint }}>clear</button>}
        </div>
      </Field>
      <Field label="Notes"><textarea style={{ ...inputStyle, minHeight: 70 }} value={f.notes} onChange={set("notes")} /></Field>

      {!isNew && consumable && (
        <Card style={{ marginTop: 6 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <Stat label="Used" value={`${qtyFmt(used)}`} sub={f.unit} />
            <Stat label="Left" value={`${qtyFmt(left)}`} sub={`${money(Math.max(left, 0) * perUnit)} value`} />
            <Stat label="Bibles" value={nBibles} sub={nBibles ? `${qtyFmt(avg)} ${f.unit} each` : "none yet"} />
          </div>
          {estLeft !== null && (
            <div style={{ fontSize: 12, color: C.dim, marginTop: 10 }}>
              ≈ <b style={{ color: C.text }}>{estLeft}</b> more Bible{estLeft === 1 ? "" : "s"} at your average usage · this item adds <b style={{ color: C.text }}>{money(avg * perUnit)}</b> to each Bible
            </div>
          )}
          {uses.length > 0 && (
            <div style={{ marginTop: 12, borderTop: `1px solid ${C.line}`, paddingTop: 8 }}>
              {uses.map((u, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.dim, padding: "3px 0" }}>
                  <span>{fmtDate(u.bible.date)} · {u.bible.name}</span>
                  <span style={mono}>{qtyFmt(u.qty)} {f.unit} · {money(u.qty * perUnit)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {!isNew && (
        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <Btn kind="ghost" onClick={() => onRebuy({ ...initial, id: newId(), date: today(), cost: 0, notes: "" })}>Rebuy (copy)</Btn>
          <Btn danger kind="ghost" onClick={del}>Delete</Btn>
        </div>
      )}
    </Sheet>
  );
}

export default function Stock({ store }) {
  const [cat, setCat] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(null);
  const fileRef = useRef(null);

  const rows = useMemo(
    () => store.items.map((i) => ({ i, rem: remainingQty(i, store.bibles) })).sort((a, b) => (b.i.date || "").localeCompare(a.i.date || "")),
    [store.items, store.bibles]
  );
  const shown = rows.filter(({ i, rem }) => (cat === "All" || i.category === cat) && (showAll || !isConsumable(i) || rem > 0.0001));

  const spent = store.items.reduce((s, i) => s + i.cost, 0);
  const onHand = rows.reduce((s, { i, rem }) => (isConsumable(i) ? s + Math.max(rem, 0) * unitCost(i) : s), 0);
  const blank = () => ({ id: newId(), category: "Leather", name: "", color: "", supplier: "", date: today(), qty: 0, unit: "sq ft", cost: 0, notes: "" });

  const days = store.lastBackup ? Math.floor((Date.now() - new Date(store.lastBackup)) / 864e5) : null;
  const needsBackup = store.items.length > 0 && (days === null || days >= 30);

  async function doExport() {
    if (await exportBackup(store)) store.markBackup();
  }
  async function doImport(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const d = await readBackup(file);
      if (confirm(`Replace everything on this device with the backup (${d.items.length} purchases, ${d.bibles.length} Bibles)?`)) store.replaceAll(d);
    } catch (err) { alert(err.message); }
  }

  return (
    <div>
      <Header kicker="SPRUCE LEATHER CO. · STOCK" title="Inventory" right={<Btn onClick={() => setEditing(blank())}>+ Add</Btn>} />

      {store.saveError && <Card style={{ borderColor: C.bad, color: C.bad, fontSize: 13 }}>Couldn't save to this device (storage full or blocked). Export a backup now.</Card>}

      <Card><div style={{ display: "flex", gap: 10 }}>
        <Stat label="On hand" value={money(onHand)} sub="at cost" />
        <Stat label="Total spent" value={money(spent)} sub={`${store.items.length} purchase${store.items.length === 1 ? "" : "s"}`} />
      </div></Card>

      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 10, marginBottom: 4 }}>
        {["All", ...CATEGORIES.map((c) => c.id)].map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
      </div>
      <label style={{ ...mono, fontSize: 11, color: C.dim, display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} style={{ accentColor: C.gold }} /> show used-up purchases
      </label>

      {shown.length === 0 && (
        <div style={{ color: C.faint, fontSize: 13, textAlign: "center", padding: "30px 10px" }}>
          {store.items.length ? "Nothing in stock for this filter." : "No inventory yet. Tap + Add for each leather or supply purchase."}
        </div>
      )}
      {shown.map(({ i, rem }) => {
        const pct = Math.max(0, Math.min(1, rem / i.qty));
        return (
          <Card key={i.id} onClick={() => setEditing(i)}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 28, height: 28, borderRadius: 4, flexShrink: 0, background: i.color || "transparent", border: `1px solid ${C.line}` }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: C.text, fontSize: 15 }} className="truncate">{i.name}</div>
                <div style={{ ...mono, fontSize: 10, color: C.faint }}>{i.category}{i.supplier ? ` · ${i.supplier}` : ""} · {fmtDate(i.date)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ ...mono, fontSize: 13, color: C.text }}>{isConsumable(i) ? `${qtyFmt(rem)} / ${qtyFmt(i.qty)}` : money(i.cost)}</div>
                <div style={{ ...mono, fontSize: 10, color: C.dim }}>{isConsumable(i) ? `${i.unit} · ${money(unitCost(i))}/${i.unit}` : "tool"}</div>
              </div>
            </div>
            {isConsumable(i) && <div style={{ height: 3, background: C.line, borderRadius: 2, marginTop: 10 }}><div style={{ width: `${pct * 100}%`, height: 3, background: pct < 0.2 ? C.bad : C.gold, borderRadius: 2 }} /></div>}
          </Card>
        );
      })}

      <div style={{ marginTop: 28, borderTop: `1px solid ${C.line}`, paddingTop: 16 }}>
        <div style={{ ...mono, fontSize: 11, letterSpacing: "0.1em", color: C.dim, marginBottom: 6 }}>BACKUP</div>
        <p style={{ fontSize: 12, color: needsBackup ? C.gold : C.faint, margin: "0 0 10px", lineHeight: 1.5 }}>
          Your data lives only on this phone. {days === null ? "No backup yet." : `Last backup ${days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} ago`}.`} Export saves a file to Files, iCloud, or email.
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <Btn kind="ghost" onClick={doExport}>Export backup</Btn>
          <Btn kind="ghost" onClick={() => fileRef.current?.click()}>Import</Btn>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={doImport} style={{ display: "none" }} />
        </div>
        <CloudBackup store={store} />
      </div>

      {editing && <ItemForm key={editing.id} initial={editing} store={store} onClose={() => setEditing(null)} onRebuy={setEditing} />}
    </div>
  );
}
