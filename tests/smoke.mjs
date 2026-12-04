// Smoke / regression testing HTTP terhadap server yang sudah berjalan.
// Default APP_URL=http://localhost:3000. Tidak memerlukan akun (memeriksa
// rute publik, redirect auth, PWA, anti shared-caching, analytics endpoint).
const BASE = process.env.APP_URL || "http://localhost:3000";

let passed = 0;
let failed = 0;
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log(`ok   ${name}`); }
  else { failed++; console.error(`FAIL ${name} ${extra}`); }
}

async function get(path, opts = {}) {
  const res = await fetch(BASE + path, { redirect: "manual", ...opts });
  const body = opts.method === "POST" ? "" : await res.text();
  return { res, body };
}

// --- halaman publik
for (const path of ["/", "/login", "/register", "/forgot-password", "/reset-password", "/offline"]) {
  const { res } = await get(path);
  check(`GET ${path} -> 200`, res.status === 200, `got ${res.status}`);
}

// landing tetap utuh
{
  const { body } = await get("/");
  check("landing memuat konten Sakuin", /Sakuin|sakuin/.test(body));
}

// --- rute terproteksi anonim -> redirect login (tanpa kebocoran data)
for (const path of ["/dashboard", "/transaksi", "/dompet", "/tabungan", "/anggaran", "/laporan", "/masukan", "/pengaturan"]) {
  const { res } = await get(path);
  const loc = res.headers.get("location") || "";
  check(`GET ${path} anon -> /login`, (res.status === 307 || res.status === 302) && loc.includes("/login"), `got ${res.status} ${loc}`);
}
for (const path of ["/admin", "/admin/users", "/admin/feedback", "/admin/analytics"]) {
  const { res } = await get(path);
  const loc = res.headers.get("location") || "";
  check(`GET ${path} anon -> /login`, (res.status === 307 || res.status === 302) && loc.includes("/login"), `got ${res.status} ${loc}`);
}

// --- TIDAK ada shared caching untuk data pribadi
{
  const { res } = await get("/dashboard");
  const cc = (res.headers.get("cache-control") || "").toLowerCase();
  check("rute pribadi tidak public/shared cache", !cc.includes("public") && !cc.includes("s-maxage"), `cache-control=${cc}`);
}

// --- PWA utuh
for (const path of ["/manifest.webmanifest", "/sw.js"]) {
  const { res } = await get(path);
  check(`GET ${path} -> 200`, res.status === 200, `got ${res.status}`);
}
{
  const { body } = await get("/manifest.webmanifest");
  try {
    const m = JSON.parse(body);
    check("manifest punya name & icons", Boolean(m.name || m.short_name) && Array.isArray(m.icons) && m.icons.length > 0);
  } catch { check("manifest JSON valid", false); }
}
{
  const { res } = await get("/sw.js");
  const cc = (res.headers.get("cache-control") || "").toLowerCase();
  check("sw.js no-cache", cc.includes("no-store") || cc.includes("no-cache"), `cache-control=${cc}`);
}

// --- analytics track endpoint tidak mengganggu & tidak membocorkan
{
  const res = await fetch(BASE + "/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "/dashboard" }),
  });
  check("POST /api/analytics/track -> 200/204", res.status === 200 || res.status === 204, `got ${res.status}`);
}
{
  const res = await fetch(BASE + "/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "/admin" }),
  });
  check("POST analytics admin path ditolak senyap", res.status === 200 || res.status === 204, `got ${res.status}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
