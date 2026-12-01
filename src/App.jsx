import React, { useState, Suspense, lazy } from "react";
import { C, mono } from "./ui.jsx";
import { useStore } from "./store.js";
import Stock from "./Stock.jsx";
import Bibles from "./Bibles.jsx";

// three.js is heavy; only load it when the Palette tab is opened
const Palette = lazy(() => import("./Palette.jsx"));

const TABS = [
  { id: "stock", label: "Stock", icon: "▤" },
  { id: "bibles", label: "Bibles", icon: "▮" },
  { id: "palette", label: "Palette", icon: "◐" },
];
const TAB_KEY = "spruce-tab";

export default function App() {
  const store = useStore();
  const [tab, setTab] = useState(() => {
    try { const t = localStorage.getItem(TAB_KEY); return TABS.some((x) => x.id === t) ? t : "stock"; } catch { return "stock"; }
  });
  const go = (t) => { setTab(t); try { localStorage.setItem(TAB_KEY, t); } catch {} window.scrollTo(0, 0); };

  return (
    <div style={{ background: C.bg, minHeight: "100vh" }}>
      {tab === "palette" ? (
        <Suspense fallback={<div style={{ ...mono, color: C.dim, padding: 40, textAlign: "center" }}>Loading…</div>}><Palette /></Suspense>
      ) : (
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "calc(env(safe-area-inset-top) + 24px) 16px 110px", fontFamily: "'Inter',sans-serif" }}>
          {tab === "stock" ? <Stock store={store} /> : <Bibles store={store} />}
        </div>
      )}
      <nav style={{ position: "fixed", left: 0, right: 0, bottom: 0, display: "flex", background: "#18110c", borderTop: `1px solid ${C.line}`, paddingBottom: "env(safe-area-inset-bottom)", zIndex: 20 }}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => go(t.id)} style={{ flex: 1, padding: "10px 0 8px", color: tab === t.id ? C.gold : C.faint, ...mono, fontSize: 10, letterSpacing: "0.08em" }}>
            <div style={{ fontSize: 18, lineHeight: 1 }}>{t.icon}</div>
            {t.label.toUpperCase()}
          </button>
        ))}
      </nav>
    </div>
  );
}
