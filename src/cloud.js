// Optional cloud backup via Supabase. Inactive unless both env vars are set at build time.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudConfigured = Boolean(url && key);

const KEEP = 10;
let client;
async function sb() {
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  }
  return client;
}
const check = ({ error }) => { if (error) throw new Error(error.message); };

export async function getUser() {
  const { data } = await (await sb()).auth.getSession();
  return data.session?.user ?? null;
}
export async function sendCode(email) {
  check(await (await sb()).auth.signInWithOtp({ email, options: { shouldCreateUser: true } }));
}
export async function verifyCode(email, token) {
  const res = await (await sb()).auth.verifyOtp({ email, token, type: "email" });
  check(res);
  return res.data.user;
}
export async function signOut() {
  await (await sb()).auth.signOut();
}
export async function latestBackup() {
  const res = await (await sb()).from("backups").select("created_at,data").order("created_at", { ascending: false }).limit(1);
  check(res);
  return res.data[0] ?? null;
}
export async function pushBackup({ items, bibles }) {
  const c = await sb();
  check(await c.from("backups").insert({ data: { app: "spruce-leather", version: 1, items, bibles } }));
  // keep only the newest KEEP backups
  const old = await c.from("backups").select("id").order("created_at", { ascending: false }).range(KEEP, KEEP + 200);
  check(old);
  if (old.data.length) check(await c.from("backups").delete().in("id", old.data.map((r) => r.id)));
}
