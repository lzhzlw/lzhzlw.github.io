# Visitor map deployment

The homepage uses ECharts and a Cloudflare Worker with D1. This is anonymous approximate **page-view** counting, not unique-visitor analytics. No cookies, raw IP addresses, precise coordinates or device identifiers are stored in D1 or GitHub. Points represent 2-degree cells and are published only after at least three views. Country totals are public. Bots and opt-out requests are filtered on a best-effort basis; the public collection endpoint is not authentication, so counts can be inflated. The map uses pinned CDN packages.

## One-time Cloudflare setup (free plan)

1. Sign in to https://dash.cloudflare.com/. In D1, create a database named `visitor-map`.
2. Open its SQL console and run the contents of [schema.sql](schema.sql).
3. In Workers & Pages, create a Worker named `visitor-map` and deploy the contents of [index.js](index.js) as an ES module. Under Bindings, add the D1 database with variable name **VISITORS**, selecting `visitor-map`. Keep request logging/observability disabled if not needed.
4. Open the deployed `https://visitor-map.<your-subdomain>.workers.dev/stats`. It should return `{"version":1,"total":0,"countries":[],"points":[]}` on a new database.
5. Set `worker_url` in [visitor-config.json](../assets/data/visitor-config.json) to the public Worker base URL (no path). Do not put any API key, token or password in GitHub.
6. Visit the homepage normally (with GPC/DNT off only if you choose). Reload the stats URL to verify a page view was collected.
7. In GitHub Actions, run **Archive visitor statistics** manually to verify the daily snapshot. The job only commits when data changes. The homepage reads the raw GitHub snapshot as a fallback, so it does not depend on Pages rebuilding when a bot commits.

The database is cumulative. Do not recreate/reset it without preserving and restoring its contents. Public snapshots omit low-frequency geographic cells and cannot restore every original database row. The old ClustrMaps counts are not available for migration. See Cloudflare's [D1 setup guide](https://developers.cloudflare.com/d1/get-started/) and [Worker geolocation example](https://developers.cloudflare.com/workers/examples/geolocation-hello-world/).
