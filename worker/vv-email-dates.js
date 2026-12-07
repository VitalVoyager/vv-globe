// Vital Voyager: "Email me these dates" Worker.
// Receives a request from the homepage globe, builds the dates email for one
// destination, and sends it through Cloudflare Email Sending (binding: EMAIL).
// Wording approved by Robert on 6 Dec 2026. Consent line and disclaimer are
// subject to counsel's review before go-live.

const SITE = "https://www.vital-voyager.com";
const FROM = { email: "dates@vital-voyager.com", name: "Vital Voyager" };
const REPLY_TO = "corporate@vitalvoyagertravel.com";
// The same data file the globe card reads, so the email matches the card.
const DEFAULT_DATA_URL =
  "https://cdn.jsdelivr.net/gh/VitalVoyager/vv-globe@main/data/destinations.json";
const ALLOWED_ORIGINS = [
  "https://www.vital-voyager.com",
  "https://vital-voyager.com",
  "https://vital-voyager-github.webflow.io",
  "https://vv-homepage-staging.webflow.io",
];
const LEVELS = {
  1: "Level 1: Exercise Normal Precautions",
  2: "Level 2: Exercise Increased Caution",
  3: "Level 3: Reconsider Travel",
  4: "Level 4: Do Not Travel",
};
const DAY = 864e5;

// ---------- dates ----------
export function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : null;
}
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];
export function longDay(t) {
  const d = new Date(t);
  return `${WD[d.getUTCDay()]}, ${MO[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
function ymd(t) {
  const d = new Date(t), p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`;
}

// Same arithmetic as the globe card: 56, 28 and 14 days before departure.
export function stages(dep, today) {
  const a = dep - 56 * DAY, bo = dep - 28 * DAY, bc = dep - 14 * DAY;
  return {
    days: Math.round((dep - today) / DAY),
    a, bo, bc, dep,
    rows: [
      { name: "8+ weeks before", when: today <= a ? `by ${longDay(a)}` : "already due" },
      {
        name: "2–4 weeks before",
        when: today < bo ? `${longDay(bo)} to ${longDay(bc)}`
          : today <= bc ? `now, until ${longDay(bc)}` : "already due",
      },
      { name: "Day of", when: longDay(dep) },
    ],
  };
}

// ---------- content ----------
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const items = (n) => `${n} item${n === 1 ? "" : "s"}`;

function numbers(block) {
  // block.b is a list of [shown number, dial string, label, ...]
  return ((block && block.b) || []).map((x) => ({ shown: x[0], label: x[2] || "" }));
}

export function facts(d) {
  const out = [];
  if (LEVELS[d.l]) {
    out.push(["U.S. State Department advisory",
      LEVELS[d.l] + (parseDay(d.d) != null ? `, issued ${longDay(parseDay(d.d)).replace(/^\w+, /, "")}` : "")]);
  }
  if (d.m) out.push(["Malaria risk", d.m]);
  if (d.w === true || d.w === false) out.push(["Tap water", d.w ? "Safe" : "Not safe"]);
  const e = numbers(d.E), a = numbers(d.A), p = numbers(d.P);
  if (e.length) out.push(["Emergency numbers", e.map((x) => `${x.shown}${x.label ? ` (${x.label})` : ""}`).join("; ")]);
  if (a.length) out.push(["Ambulance", a.map((x) => `${x.shown}${x.label ? ` (${x.label})` : ""}`).join("; ")]);
  if (p.length) out.push(["U.S. Embassy", p.map((x) => `${x.shown}${x.label ? ` (${x.label})` : ""}`).join("; ")]);
  return out;
}

export function buildEmail(d, dep, today) {
  const st = stages(dep, today), q = d.q || [0, 0, 0], f = facts(d);
  const dossier = `${SITE}/destinations/${d.s}`, signup = `${SITE}/app/signup`;
  const away = st.days === 0 ? "That is today." : st.days === 1 ? "That is tomorrow." : `That is ${st.days} days away.`;
  const late = today > st.a ? "Less than 8 weeks to go: the first stage of this checklist is already due." : "";
  const subject = `Your ${d.n} checklist dates and key facts`;
  const why = "You are receiving this because you asked for these dates on vital-voyager.com.";
  const disc = "Vital Voyager is physician-curated travel health reference. It is not medical advice. " +
    "Rules and risks change; confirm with your own clinician and official sources before you travel.";

  const text = [
    `Your dates for ${d.n}`,
    `You leave ${longDay(dep)}. ${away}`,
    late, "",
    ...st.rows.map((r, i) => `${r.name}: ${r.when} (${items(q[i])} in the dossier)`),
    "", "A calendar file is attached. Open it to add these dates to your calendar.",
    "", `${d.n} at a glance`,
    ...f.map(([k, v]) => `- ${k}: ${v}`),
    "", "Members get these numbers as one-tap call buttons in the Vital Voyager app when it launches.",
    "", "See what is on your checklist",
    `The full ${d.n} dossier lists every item under each stage, with vaccines, medicines rules, hospitals and physician notes.`,
    `Start free: ${signup}`, `See the ${d.n} dossier: ${dossier}`,
    "", why, "", disc, "", "Vital Voyager LLC",
  ].filter((x) => x !== null && x !== undefined).join("\n").replace(/\n{3,}/g, "\n\n");

  const NAVY = "#071C2F", GOLD = "#B3904C", CREAM = "#F4EDDF";
  const td = `padding:10px 12px;border-bottom:1px solid #e3dccb;font-size:15px;line-height:1.4;color:${NAVY};vertical-align:top`;
  const btn = (href, label, solid) =>
    `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;font-size:14px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;${solid
      ? `background:${GOLD};color:${NAVY};border:1px solid ${GOLD}` : `background:#ffffff;color:${NAVY};border:1px solid ${GOLD}`}">${esc(label)}</a>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:Arial,Helvetica,sans-serif;color:${NAVY}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e3dccb">
<tr><td style="background:${NAVY};padding:18px 24px;color:#ffffff;font-family:Georgia,'Times New Roman',serif;font-size:22px">Vital Voyager</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:normal;color:${NAVY}">Your dates for ${esc(d.n)}</h1>
<p style="margin:0 0 16px;font-size:16px;line-height:1.5">You leave ${esc(longDay(dep))}. ${esc(away)}</p>
${late ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#8a5a00">${esc(late)}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${GOLD}">
<tr><th align="left" style="${td};font-size:12px;text-transform:uppercase;letter-spacing:.08em">Checklist stage</th><th align="left" style="${td};font-size:12px;text-transform:uppercase;letter-spacing:.08em">When</th><th align="left" style="${td};font-size:12px;text-transform:uppercase;letter-spacing:.08em">In the dossier</th></tr>
${st.rows.map((r, i) => `<tr><td style="${td}"><b>${esc(r.name)}</b></td><td style="${td}">${esc(r.when)}</td><td style="${td}">${esc(items(q[i]))}</td></tr>`).join("\n")}
</table>
<p style="margin:16px 0 24px;font-size:15px;line-height:1.5">A calendar file is attached. Open it to add these dates to your calendar.</p>
<h2 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:normal;color:${NAVY}">${esc(d.n)} at a glance</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${GOLD}">
${f.map(([k, v]) => `<tr><td style="${td};width:38%"><b>${esc(k)}</b></td><td style="${td}">${esc(v)}</td></tr>`).join("\n")}
</table>
<p style="margin:16px 0 24px;font-size:15px;line-height:1.5">Members get these numbers as one-tap call buttons in the Vital Voyager app when it launches.</p>
<h2 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:normal;color:${NAVY}">See what is on your checklist</h2>
<p style="margin:0 0 16px;font-size:15px;line-height:1.5">The full ${esc(d.n)} dossier lists every item under each stage, with vaccines, medicines rules, hospitals and physician notes.</p>
<p style="margin:0 0 8px">${btn(signup, "Start free", true)}${btn(dossier, `See the ${d.n} dossier`, false)}</p>
</td></tr>
<tr><td style="padding:16px 24px;background:${CREAM};font-size:12px;line-height:1.5;color:#4a5560">
<p style="margin:0 0 8px">${esc(why)}</p><p style="margin:0 0 8px">${esc(disc)}</p><p style="margin:0">Vital Voyager LLC</p>
</td></tr></table></td></tr></table></body></html>`;

  return { subject, text, html, ics: buildIcs(d, st, today, dossier) };
}

export function buildIcs(d, st, today, dossier) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const ev = (key, start, endExclusive, title) => [
    "BEGIN:VEVENT", `UID:${key}-${d.s}-${ymd(st.dep)}@vital-voyager.com`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(start)}`, `DTEND;VALUE=DATE:${ymd(endExclusive)}`,
    `SUMMARY:${title}`, `DESCRIPTION:Checklist stage for your trip. Open the dossier: ${dossier}`,
    `URL:${dossier}`, "TRANSP:TRANSPARENT", "END:VEVENT",
  ];
  const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vital Voyager//Checklist dates//EN",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  if (today <= st.a) out.push(...ev("8wk", st.a, st.a + DAY, `${d.n}: 8+ weeks before checklist due`));
  if (today <= st.bc) out.push(...ev("2-4wk", Math.max(st.bo, today), st.bc + DAY, `${d.n}: 2–4 weeks before checklist`));
  out.push(...ev("dayof", st.dep, st.dep + DAY, `${d.n}: day-of checklist (departure)`));
  out.push("END:VCALENDAR");
  return out.join("\r\n") + "\r\n";
}

// ---------- request handling ----------
function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}
const json = (body, status, origin) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(origin) } });

async function loadDestination(env, slug) {
  const res = await fetch(env.DATA_URL || DEFAULT_DATA_URL, { cf: { cacheTtl: 900, cacheEverything: true } });
  if (!res.ok) throw new Error("data " + res.status);
  const data = await res.json();
  return (data.dest || []).find((x) => x.s === slug) || null;
}

// ---------- membership ----------
// A signed-in paying member skips the one-country rule (Robert, 7 Dec 2026: checked by the server).
// The page sends the visitor's own sign-in token; this Worker asks the membership database (Supabase)
// who the token belongs to and what plan that account is on. Nothing the page says about the plan is
// trusted. Any failure means "not a member", so the ordinary limits apply.
// Settings: SUPABASE_ANON_KEY (the project's public key; without it this check is off),
// SUPABASE_URL (optional override), PAID_TIERS (optional, default "voyager,elite"),
// MEMBER_BYPASS = "off" switches the check off without a code change.
const DEFAULT_SUPABASE_URL = "https://xodqbhjkufgnbfdyslfg.supabase.co";
export async function memberCheck(request, env) {
  try {
    if (!env.SUPABASE_ANON_KEY || String(env.MEMBER_BYPASS || "").toLowerCase() === "off") return null;
    const m = /^Bearer ([A-Za-z0-9._-]{20,4096})$/.exec(request.headers.get("Authorization") || "");
    if (!m) return null;
    const base = String(env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
    const headers = { apikey: env.SUPABASE_ANON_KEY, Authorization: "Bearer " + m[1] };
    const u = await fetch(base + "/auth/v1/user", { headers });
    if (!u.ok) { console.log(JSON.stringify({ event: "member_check", stage: "sign-in not accepted", status: u.status })); return null; }
    const user = await u.json();
    if (!user || !/^[0-9a-f-]{36}$/i.test(user.id || "")) return null;
    const r = await fetch(base + "/rest/v1/profiles?select=subscription_tier&id=eq." + user.id, { headers });
    if (!r.ok) { console.log(JSON.stringify({ event: "member_check", stage: "profile read failed", status: r.status })); return null; }
    const rows = await r.json();
    const tier = String((rows && rows[0] && rows[0].subscription_tier) || "").toLowerCase();
    const paid = String(env.PAID_TIERS || "voyager,elite").toLowerCase().split(",").map((x) => x.trim());
    console.log(JSON.stringify({ event: "member_check", stage: "profile read", rows: Array.isArray(rows) ? rows.length : -1, tier: tier || "(none)" }));
    return paid.includes(tier) ? { id: user.id, tier } : null;
  } catch (e) {
    console.error("member check failed", e && e.message);
    return null;
  }
}

function b64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    if (url.pathname !== "/dates") return new Response("Not found", { status: 404 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ ok: false, error: "origin" }, 403, origin);

    let body;
    try { body = await request.json(); } catch { return json({ ok: false, error: "body" }, 400, origin); }
    const email = String(body.email || "").trim().toLowerCase();
    const slug = String(body.slug || "").trim().toLowerCase();
    const dep = parseDay(body.dep);
    if (body.website) return json({ ok: true }, 200, origin); // hidden field: bots fill it, people do not
    if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/.test(email) || email.length > 254) return json({ ok: false, error: "email" }, 400, origin);
    if (!/^[a-z0-9-]{1,80}$/.test(slug) || dep == null) return json({ ok: false, error: "input" }, 400, origin);

    // "Today" as the visitor's calendar sees it, kept within a day of the server's date.
    const nowUtc = parseDay(new Date().toISOString().slice(0, 10));
    let today = parseDay(body.today);
    if (today == null || Math.abs(today - nowUtc) > DAY) today = nowUtc;
    if (dep < today) return json({ ok: false, error: "past" }, 400, origin);
    if (dep > today + 730 * DAY) return json({ ok: false, error: "far" }, 400, origin);

    const EXEMPT = String(env.EXEMPT || "corporate@vitalvoyagertravel.com,robert.page@vitalvoyagertravel.com").toLowerCase().split(",").map((x) => x.trim()); const exempt = EXEMPT.includes(email); const hex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join(""); const at = email.lastIndexOf("@"); let local = email.slice(0, at).split("+")[0]; const dom = email.slice(at + 1); if (dom === "gmail.com" || dom === "googlemail.com") local = local.replace(/\./g, ""); const ekey = "e:" + (await hex(local + "@" + dom)); const ipkey = "ip:" + (await hex(request.headers.get("CF-Connecting-IP") || "none")) + ":" + new Date().toISOString().slice(0, 10); let rec = null, ipn = 0, mn = 0; const member = exempt ? null : await memberCheck(request, env); const mkey = member ? "m:" + member.id + ":" + new Date().toISOString().slice(0, 10) : null; if (member) { mn = parseInt((await env.LIMITS.get(mkey)) || "0", 10); if (mn >= 20) return json({ ok: false, error: "daily_limit" }, 429, origin); } else if (!exempt) { rec = await env.LIMITS.get(ekey, "json"); if (rec && rec.slug !== slug) return json({ ok: false, error: "one_country", slug: rec.slug }, 403, origin); const recent = rec ? (rec.sends || []).filter((t) => t > Date.now() - 30 * DAY) : []; if (recent.length >= 3) return json({ ok: false, error: "resend_limit" }, 429, origin); ipn = parseInt((await env.LIMITS.get(ipkey)) || "0", 10); if (ipn >= 5) return json({ ok: false, error: "daily_limit" }, 429, origin); } // Guard against a double submit: one send per address, destination and date in 10 minutes.
    const key = new Request(`https://dedupe.invalid/${encodeURIComponent(email)}/${slug}/${body.dep}`);
    const cache = caches.default;
    if (await cache.match(key)) return json({ ok: true, duplicate: true }, 200, origin);

    let d;
    try { d = await loadDestination(env, slug); } catch { return json({ ok: false, error: "data" }, 502, origin); }
    if (!d) return json({ ok: false, error: "destination" }, 404, origin);

    const m = buildEmail(d, dep, today);
    try {
      await env.EMAIL.send({
        to: email, from: FROM, replyTo: REPLY_TO, subject: m.subject, text: m.text, html: m.html,
        attachments: [{
          content: new TextEncoder().encode(m.ics), filename: `vital-voyager-${d.s}-dates.ics`,
          type: "text/calendar", disposition: "attachment",
        }],
      });
    } catch (e) {
      console.error("send failed", e && e.code, e && e.message);
      return json({ ok: false, error: "send" }, 502, origin);
    }
    ctx.waitUntil(cache.put(key, new Response("1", { headers: { "Cache-Control": "max-age=600" } }))); if (member) { ctx.waitUntil(env.LIMITS.put(mkey, String(mn + 1), { expirationTtl: 172800 })); } else if (!exempt) { const sends = ((rec && rec.sends) || []).filter((t) => t > Date.now() - 30 * DAY).concat(Date.now()); ctx.waitUntil(env.LIMITS.put(ekey, JSON.stringify({ slug, sends }))); ctx.waitUntil(env.LIMITS.put(ipkey, String(ipn + 1), { expirationTtl: 172800 })); }

    // Leads list: not connected yet. Waiting on a check of the member app's /app/api/leads route.
    // When connected, save { email, slug, dep, updates: !!body.updates, source: "globe-dates" } here.
    console.log(JSON.stringify({ event: "dates_email_sent", slug, updates: !!body.updates, member: member ? member.tier : null }));
    return json({ ok: true }, 200, origin);
  },
};
