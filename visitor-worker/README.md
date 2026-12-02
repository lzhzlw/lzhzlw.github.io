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

## Upgrade: guestbook comments and reactions

For an existing visitor-map deployment, **do not delete or recreate the D1 database**.

1. In the existing D1 database SQL console, run all statements in [guestbook.sql](guestbook.sql). These create new tables and do not modify visits. The migration is safe to repeat.
2. In the existing visitor-map Worker editor, replace the complete Worker code with the updated [index.js](index.js) and deploy. Keep the existing VISITORS binding.
3. Verify https://visitor-map.lzhzlw.workers.dev/guestbook returns {"comments":[],"reactions":[]} initially, and /stats still returns the cumulative visitor data.
4. Refresh the homepage, post a signed comment and react anonymously.

### Moderation

Comments require a self-declared display name (not identity verification), contain at most 1000 characters, and remain private until approved. The public API displays the latest 100 approved comments. Reactions require no name, are counted immediately and are limited to one of each emoji per browser via local storage (not a verified unique-person limit). Global rate limits, a honeypot, bounded bodies and a pending queue cap provide basic abuse protection; public endpoints can still be targeted. No IP or user identity is stored by this application. Comments/reactions stay in D1 and are **not** included in the public visitor JSON archive.

In D1 SQL console, list pending comments:

```sql
SELECT id, name, message, created_at
FROM guestbook_comments
WHERE approved = 0
ORDER BY id DESC;
```

Approve a comment (replace 123 with its ID):

```sql
UPDATE guestbook_comments SET approved = 1 WHERE id = 123;
```

Delete spam or unwanted comments (replace 123 with its ID):

```sql
DELETE FROM guestbook_comments WHERE id = 123;
```

Old Giscus discussions are not deleted or automatically imported.
