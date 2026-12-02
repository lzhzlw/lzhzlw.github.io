// Cloudflare Worker. Store aggregate page views only; never store IPs or identifiers.
const ORIGIN = "https://lzhzlw.github.io";
function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": ORIGIN, "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }});
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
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
