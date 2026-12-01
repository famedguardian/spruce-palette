import React, { useEffect, useState } from "react";
import { C, mono, inputStyle, Btn } from "./ui.jsx";
import { cloudConfigured, getUser, sendCode, verifyCode, signOut, latestBackup, pushBackup } from "./cloud.js";

const when = (iso) => new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export default function CloudBackup({ store }) {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [remote, setRemote] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cloudConfigured) getUser().then(setUser).catch(() => setUser(null));
  }, []);
  useEffect(() => {
    if (user) latestBackup().then(setRemote).catch((e) => setMsg(e.message));
  }, [user]);

  const run = (fn) => async () => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e.message || "Something went wrong"); }
    setBusy(false);
  };

  const label = <div style={{ ...mono, fontSize: 11, letterSpacing: "0.1em", color: C.dim, margin: "22px 0 6px" }}>CLOUD BACKUP</div>;
  if (!cloudConfigured)
    return <>{label}<p style={{ fontSize: 12, color: C.faint, margin: 0 }}>Not set up yet — see the README ("Cloud backup").</p></>;
  if (user === undefined) return <>{label}<p style={{ fontSize: 12, color: C.faint }}>Checking…</p></>;

  if (!user)
    return (
      <>
        {label}
        <p style={{ fontSize: 12, color: C.faint, margin: "0 0 10px", lineHeight: 1.5 }}>Sign in once with your email. We'll send a 6-digit code.</p>
        <input style={{ ...inputStyle, marginBottom: 8 }} type="email" autoCapitalize="none" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value.trim())} />
        {sent && <input style={{ ...inputStyle, marginBottom: 8 }} inputMode="numeric" autoComplete="one-time-code" placeholder="code from email" value={code} onChange={(e) => setCode(e.target.value.trim())} />}
        <div style={{ display: "flex", gap: 10 }}>
          <Btn kind="ghost" disabled={busy || !email} onClick={run(async () => { await sendCode(email); setSent(true); setMsg("Code sent. Check your email."); })}>{sent ? "Resend code" : "Send code"}</Btn>
          {sent && <Btn disabled={busy || !code} onClick={run(async () => setUser(await verifyCode(email, code)))}>Sign in</Btn>}
        </div>
        {msg && <p style={{ fontSize: 12, color: C.gold }}>{msg}</p>}
      </>
    );

  const push = run(async () => {
    const localEmpty = !store.items.length && !store.bibles.length;
    if (localEmpty && remote && !confirm("This phone has no data. Backing up now would replace your newest cloud backup with an empty one (older backups are kept). Continue?")) return;
    await pushBackup(store);
    store.markBackup();
    setRemote(await latestBackup());
    setMsg("Backed up.");
  });
  const pull = run(async () => {
    const r = await latestBackup();
    if (!r) return setMsg("No cloud backup yet.");
    const { items = [], bibles = [] } = r.data;
    if (!confirm(`Replace everything on this phone with the cloud backup from ${when(r.created_at)} (${items.length} purchases, ${bibles.length} Bibles)?`)) return;
    store.replaceAll({ items, bibles, lastBackup: new Date().toISOString() });
    setMsg("Restored.");
  });

  return (
    <>
      {label}
      <p style={{ fontSize: 12, color: C.faint, margin: "0 0 10px", lineHeight: 1.5 }}>
        Signed in as {user.email}. {remote ? `Latest cloud backup: ${when(remote.created_at)}.` : "No cloud backup yet."} The 10 most recent are kept.
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Btn disabled={busy} onClick={push}>Back up now</Btn>
        <Btn kind="ghost" disabled={busy || !remote} onClick={pull}>Restore latest</Btn>
        <Btn kind="ghost" disabled={busy} onClick={run(async () => { await signOut(); setUser(null); setSent(false); setCode(""); setRemote(null); })}>Sign out</Btn>
      </div>
      {msg && <p style={{ fontSize: 12, color: C.gold }}>{msg}</p>}
    </>
  );
}
