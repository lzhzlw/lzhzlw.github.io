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

## Upgrade: public guestbook

For an existing visitor-map deployment, **do not delete or recreate the D1 database**.

1. If you have not already run the guestbook migration, run [guestbook.sql](guestbook.sql) in the existing D1 SQL console. The migration is safe to repeat and leaves visits unchanged. If previously installed, no schema change is necessary.
2. Replace the existing visitor-map Worker's entire code with [index.js](index.js) and deploy. Keep the VISITORS binding.
3. Verify https://visitor-map.lzhzlw.workers.dev/guestbook returns {"mode":"direct","comments":[]} for an empty guestbook, and /stats still returns visitor data.
4. Refresh the homepage and post a signed comment. It should appear immediately.

### Administer comments

New comments require a self-declared display name and 1–1000 characters of plain text. No registration, identity verification, or advance approval. The public API displays the latest 100 published comments. Old pending comments (if any) remain private until explicitly published or deleted. The previous reaction table, if created, is left intact but unused; reaction API and UI are disabled.

Spam protections are best-effort: a global limit of five submissions per minute, a hidden honeypot field, body limits, and text-only display. No raw IPs are stored by the application. Comments can contain voluntarily entered personal information; do not post sensitive details. Data stays in D1, not the public GitHub visitor archive. Unauthenticated posting may still attract spam.

Manage comments from Cloudflare's authenticated D1 console, not the public website. List comments (including older pending entries):

```sql
SELECT id, name, message, created_at, approved
FROM guestbook_comments
ORDER BY id DESC;
```

Delete a comment (replace 123 with the actual ID):

```sql
DELETE FROM guestbook_comments WHERE id = 123;
```

Alternatively, hide a published comment while retaining the row:

```sql
UPDATE guestbook_comments SET approved = 0 WHERE id = 123;
```

No public deletion route is exposed. Old Giscus discussions are not deleted or imported.

## 如何删除留言

进入 [Cloudflare 控制台](https://dash.cloudflare.com/)，打开 `visitor-map` 的 D1 数据库 Console（Workers & Pages / D1 SQL Database）。仅管理员可以在后台管理留言。

**查看所有留言：**

```sql
SELECT * FROM guestbook_comments
ORDER BY id DESC;
```

**删除指定留言**（假设留言 ID 为 3）：

```sql
DELETE FROM guestbook_comments
WHERE id = 3;
```

**仅隐藏留言，保留数据库记录：**

```sql
UPDATE guestbook_comments
SET approved = 0
WHERE id = 3;
```

**恢复已隐藏的留言：**

```sql
UPDATE guestbook_comments
SET approved = 1
WHERE id = 3;
```

执行前先核对留言 ID，将示例中的 `3` 改为实际 ID。删除不可直接撤销；隐藏可恢复。刷新主页即可查看修改结果。请勿删除 `visits` 表或整个 D1 数据库。

