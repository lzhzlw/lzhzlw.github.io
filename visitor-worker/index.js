// Cloudflare Worker: aggregate page views and signed public comments; no raw IP storage.
const ORIGIN = "https://lzhzlw.github.io";
function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": ORIGIN, "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }});
}
async function readGuestbookBody(request) {
  if (!request.body) throw new Error("Missing request body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0, body = "";
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) { await reader.cancel(); throw new Error("Request too large"); }
    body += decoder.decode(value,{stream:true});
  }
  return JSON.parse(body+decoder.decode());
}
async function guestbook(request, db, path) {
  if (request.method === "GET" && path === "/guestbook") {
    const {results: comments} = await db.prepare(
      "SELECT id,name,message,created_at FROM guestbook_comments WHERE approved=1 ORDER BY id DESC LIMIT 100"
    ).all();
    return json({mode:"direct",comments});
  }
  if (request.method !== "POST" || path !== "/guestbook/comment") return json({error:"Not found"},404);
  if (request.headers.get("Origin") !== ORIGIN) return json({error:"Forbidden"},403);
  if (/bot|crawler|spider|headless|preview/i.test(request.headers.get("User-Agent") || "")) return json({error:"Request blocked"},403);
  let data;
  try {data=await readGuestbookBody(request);} catch (_) {return json({error:"Invalid request"},400);}
  if (!data || typeof data !== "object") return json({error:"Invalid request"},400);
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";
  if (data.website) return json({error:"Request blocked"},400);
  if (!name || name.length > 80 || !message || message.length > 1000)
    return json({error:"Please enter a name (1–80 characters) and a message (1–1000 characters)."},400);
  const minute=Math.floor(Date.now()/60000);
  const result=await db.prepare(
    "INSERT INTO guestbook_rate(kind,minute,requests) VALUES (?1,?2,1) ON CONFLICT(kind) DO UPDATE SET minute=excluded.minute,requests=CASE WHEN guestbook_rate.minute=excluded.minute THEN guestbook_rate.requests+1 ELSE 1 END WHERE guestbook_rate.minute<>excluded.minute OR guestbook_rate.requests<?3"
  ).bind("comment",minute,5).run();
  if (!result.meta.changes) return json({error:"Too many requests. Please try again in a minute."},429);
  await db.prepare("INSERT INTO guestbook_comments(name,message,approved) VALUES (?1,?2,1)").bind(name,message).run();
  return json({ok:true},201);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/guestbook" || path.startsWith("/guestbook/")) {
      try {return await guestbook(request,env.VISITORS,path);} catch (_) {return json({error:"Guestbook temporarily unavailable."},503);}
    }
    if (request.method === "GET" && path === "/stats") {
      const { results: countries } = await env.VISITORS.prepare(
        "SELECT country, SUM(views) AS views FROM visits GROUP BY country ORDER BY country"
      ).all();
      const { results: points } = await env.VISITORS.prepare(
        "SELECT lon, lat, SUM(views) AS views FROM visits WHERE lon BETWEEN -180 AND 180 AND lat BETWEEN -90 AND 90 GROUP BY lon, lat HAVING SUM(views) >= 3 ORDER BY lon, lat"
      ).all();
      return json({version: 1, total: countries.reduce((n, r) => n + r.views, 0),
        countries, points});
    }
    if (request.method !== "POST" || path !== "/collect") return json({error:"Not found"}, 404);
    if (request.headers.get("Origin") !== ORIGIN) return json({error:"Forbidden"}, 403);
    if (request.headers.get("DNT") === "1" || request.headers.get("Sec-GPC") === "1" ||
        /bot|crawler|spider|headless|preview/i.test(request.headers.get("User-Agent") || "")) {
      return new Response(null, {status:204, headers:{"Access-Control-Allow-Origin":ORIGIN}});
    }
    // Round coordinates to 2-degree cells; no exact city or address.
    const cf = request.cf || {};
    const country = /^[A-Z]{2}$/.test(cf.country || "") ? cf.country : "ZZ";
    const hasCoordinates = cf.latitude != null && cf.longitude != null &&
      String(cf.latitude).trim() !== "" && String(cf.longitude).trim() !== "" &&
      Number.isFinite(Number(cf.latitude)) && Number.isFinite(Number(cf.longitude)) &&
      Math.abs(Number(cf.latitude)) <= 90 && Math.abs(Number(cf.longitude)) <= 180;
    const lat = hasCoordinates ? Math.round(Number(cf.latitude) / 2) * 2 : 999;
    const lon = hasCoordinates ? Math.round(Number(cf.longitude) / 2) * 2 : 999;
    await env.VISITORS.prepare(
      "INSERT INTO visits(country, lon, lat, views) VALUES (?1, ?2, ?3, 1) ON CONFLICT(country,lon,lat) DO UPDATE SET views=views+1"
    ).bind(country, lon, lat).run();
    return new Response(null, {status:204, headers:{"Access-Control-Allow-Origin":ORIGIN}});
  }
};
