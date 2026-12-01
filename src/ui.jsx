import React from "react";

export const C = {
  bg: "#201812", card: "#2B2118", line: "#3a2f24", gold: "#B8935A",
  text: "#EDE4D3", dim: "#9C8F7C", faint: "#6f6558", bad: "#C9695F", good: "#8FB08A",
};
export const mono = { fontFamily: "'IBM Plex Mono',monospace" };
export const serif = { fontFamily: "'Fraunces',serif" };

export const money = (n) =>
  (n < 0 ? "-" : "") + "$" + Math.abs(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const qtyFmt = (n) => String(Math.round((n || 0) * 1000) / 1000);
export const today = () => new Date().toLocaleDateString("en-CA");
export const fmtDate = (d) => {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

// 16px font keeps iOS Safari from zooming the page when an input is focused
export const inputStyle = {
  width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.line}`,
  color: C.text, borderRadius: 4, padding: "10px 10px", fontSize: 16, outline: "none",
  fontFamily: "'Inter',sans-serif", WebkitAppearance: "none", appearance: "none", minHeight: 44,
};

export function Field({ label, hint, children, style }) {
  return (
    <label style={{ display: "block", marginBottom: 14, ...style }}>
      <div style={{ ...mono, fontSize: 10, letterSpacing: "0.1em", color: C.dim, marginBottom: 5, textTransform: "uppercase" }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 11, color: C.faint, marginTop: 4 }}>{hint}</div>}
    </label>
  );
}

export function Btn({ children, onClick, kind = "solid", danger, style, disabled }) {
  const base = { ...mono, fontSize: 12, padding: "10px 16px", borderRadius: 999, minHeight: 40, opacity: disabled ? 0.4 : 1 };
  const look = danger
    ? { border: `1px solid ${C.bad}`, color: C.bad }
    : kind === "solid"
    ? { background: C.gold, color: C.bg }
    : { border: `1px solid ${C.line}`, color: C.dim };
  return <button disabled={disabled} onClick={onClick} style={{ ...base, ...look, ...style }}>{children}</button>;
}

export function Chip({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...mono, fontSize: 11, padding: "6px 12px", borderRadius: 999, whiteSpace: "nowrap", flexShrink: 0,
        border: `1px solid ${active ? C.gold : C.line}`, color: active ? C.gold : C.dim,
      }}
    >
      {children}
    </button>
  );
}

export function Stat({ label, value, sub }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ ...mono, fontSize: 10, letterSpacing: "0.08em", color: C.faint, textTransform: "uppercase" }}>{label}</div>
      <div style={{ ...serif, fontSize: 20, color: C.text, marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: C.dim }}>{sub}</div>}
    </div>
  );
}

export function Card({ children, onClick, style }) {
  return (
    <div
      onClick={onClick}
      style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 6, padding: 14, marginBottom: 10, cursor: onClick ? "pointer" : "default", ...style }}
    >
      {children}
    </div>
  );
}

export function Header({ kicker, title, right }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderBottom: `1px solid ${C.line}`, paddingBottom: 14, marginBottom: 16 }}>
      <div>
        <div style={{ ...mono, fontSize: 11, letterSpacing: "0.14em", color: C.gold }}>{kicker}</div>
        <h1 style={{ ...serif, fontWeight: 600, fontSize: 28, color: "#F3EBDA", margin: "4px 0 0" }}>{title}</h1>
      </div>
      {right}
    </div>
  );
}

// full-screen modal editor
export function Sheet({ title, onClose, onSave, saveLabel = "Save", children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: C.bg, zIndex: 50, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "calc(env(safe-area-inset-top) + 12px) 16px 12px", borderBottom: `1px solid ${C.line}` }}>
        <button onClick={onClose} style={{ ...mono, fontSize: 13, color: C.dim, minHeight: 40 }}>Cancel</button>
        <div style={{ ...serif, color: C.text, fontSize: 17 }}>{title}</div>
        {onSave ? <button onClick={onSave} style={{ ...mono, fontSize: 13, color: C.gold, minHeight: 40 }}>{saveLabel}</button> : <span style={{ width: 50 }} />}
      </div>
      <div style={{ flex: 1, overflowY: "auto", WebkitOverflowScrolling: "touch", padding: "16px 16px calc(env(safe-area-inset-bottom) + 40px)" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>{children}</div>
      </div>
    </div>
  );
}
