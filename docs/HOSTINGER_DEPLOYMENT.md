# CANBROAD — Hostinger Production Deployment & Operations Guide

This guide covers deploying the database-driven CANBROAD Next.js application and Admin CMS onto **Hostinger** (Node.js Web App / Cloud / VPS hosting with Hostinger MySQL / MariaDB).

---

## 1. Runtime & Software Requirements

- **Node.js**: **v22 LTS** (verified on `v22.15.0`; Next.js `16.5.0` requires Node.js `>= 20.9.0`).
- **Database**: **MySQL 8.0+** or **Hostinger MariaDB 10.6+ / 11.x** supporting `InnoDB`, `utf8mb4`, `utf8mb4_unicode_ci`, and standard foreign keys.
- **Process Manager**: Hostinger Node.js App Manager (`next start`) or PM2 on Hostinger VPS behind Nginx/OpenLiteSpeed with HTTPS enabled.
- **Package Manager**: `npm` (matching `package-lock.json`).

> **Note on Hosting Differences (Vercel vs Hostinger):**
> Vercel deploys serverless functions with ephemeral filesystems and typically requires external hosted MySQL + remote object storage or Vercel-managed cache adapters. Hostinger persistent Node.js or VPS hosting runs a long-lived Next.js process (`next start`) connecting over localhost (`127.0.0.1`) or Hostinger's internal MySQL host, giving persistent `.next` Cache Components storage on disk.

---

## 2. Database Creation on Hostinger

1. Open **hPanel -> Databases -> Management**.
2. Create a new database (for example, `uXXXXXXXX_canbroad`) and a dedicated database user.
3. Verify the database default character set and collation support **`utf8mb4`** / **`utf8mb4_unicode_ci`** (all migration tables explicitly enforce `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`).
4. Note the database host shown in hPanel:
   - On Hostinger Shared / Cloud / Business Node.js hosting on the same server, use `127.0.0.1` or `localhost` (prefer `127.0.0.1` if TCP socket pooling is needed).
   - Never expose port `3306` publicly unless strictly restricted by IP firewall.

### Required Database Permissions

Grant the application user privileges **scoped only to the CANBROAD database**:

- **During migrations (`db:migrate`)**: `SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES` (or `ALL PRIVILEGES ON <db>.*` during setup).
- **Normal production runtime**: `SELECT, INSERT, UPDATE, DELETE` is sufficient once migrations are applied.
- Do **not** grant `SUPER`, `FILE`, or global permissions on `*.*`.
- Note: Our migration safety layer rejects `DROP DATABASE`, `DROP TABLE`, and `TRUNCATE` statements.

---

## 3. Environment Configuration

Configure environment variables in **Hostinger hPanel -> Node.js -> Environment Variables** (or `.env.local` on VPS with `chmod 600 .env.local`). Never commit `.env` or `.env.local` to Git.

```ini
NODE_ENV=production

# Database Connection (MySQL 8 / MariaDB)
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_db_username
DB_PASSWORD=your_strong_db_password
DB_NAME=your_db_name

# Optional connection tuning
# DB_POOL_LIMIT=10
# DB_SSL=false
```

> **Important Security Note on Same-Origin & Cookies:**
> Ensure Hostinger's HTTPS reverse proxy forwards standard `Host`, `X-Forwarded-Host`, and `X-Forwarded-Proto` headers cleanly. In production (`NODE_ENV=production`), admin session cookies set `HttpOnly; SameSite=Lax; Secure`, and Admin Server Actions / API endpoints strictly verify `Origin` / `Referer` matching `Host`.

---

## 4. Database Preflight, Migrations & Seeding

Connect via SSH (Hostinger Terminal / SSH) inside the deployed project directory before starting the live server:

### Step 1: Verify Connection & Target Database

```bash
npm run db:test
```

Confirm the output prints the intended host, database name, and server version (`SELECT DATABASE(), VERSION()`).

### Step 2: Check Pending Migrations & Run Schema Migration

```bash
npm run db:migrate:status
npm run db:migrate
```

What `npm run db:migrate` guarantees:
- Acquires a MySQL/MariaDB advisory lock (`GET_LOCK`) so concurrent runners cannot overlap.
- Records version + SHA-256 checksum for every applied `.sql` file in `schema_migrations`.
- Blocks execution if any previously applied migration file has been altered.
- Never runs `DROP DATABASE`, `DROP TABLE`, or `TRUNCATE`.

### Step 3: Seed All Initial CANBROAD Content (Idempotent)

```bash
npm run db:seed
```

Verify the summary report confirms all expected CANBROAD records are inserted with `0 Failed`:
- `site_settings`: 23
- `office_locations`: 1 (Calicut Head Office)
- `stats`: 4
- `destinations`: 8
- `destination_sections`: 64
- `services`: 5
- `service_highlights`: 15
- `intakes`: 8
- `testimonials`: 6
- `blog_posts`: 5
- `study_levels`: 2
- `study_areas`: 5
- `page_metadata`: 11
- `page_sections`: 38
- Empty tables (`partner_universities`, `courses`, `events`, `enquiries`, `admin_users`): 0 fabricated rows.

Re-running `npm run db:seed` in the future is safe — it skips existing records by natural key and preserves all administrator edits and active/inactive flags.

---

## 5. Creating Administrator Accounts

Public registration is intentionally disabled, and zero default passwords are seeded. Provision admin accounts exclusively via CLI:

```bash
npm run db:create-admin
```

You will be prompted securely for:
- Administrator email
- Full name
- Role (`super_admin`, `admin`, or `editor`)
- Password (minimum **12 characters** containing uppercase, lowercase, and numbers)

To rotate an existing admin's password cleanly:

```bash
node scripts/db-create-admin.mjs --email admin@canbroad.com --name "Admin Name" --update-password
```

---

## 6. Production Build & Startup

Build the Next.js 16.5 application **after** the database is migrated and seeded (so static shells and `generateStaticParams` read live database content during build):

```bash
npm ci --omit=dev=false
npm run build
```

Then start the application server:

```bash
npm run start
```

Verify health & live content immediately after boot:
- `GET /api/health/db` returns `{"ok":true,...}`
- Public pages (`/`, `/destinations`, `/services`, `/blog`, `/contact`) load live database content without errors
- `/admin/login` authenticates cleanly over HTTPS and sets the `HttpOnly` `canbroad_admin_session` cookie

---

## 7. Persistent Media Storage Strategy

During project audit, **no pre-existing Cloudinary or cloud upload integration was found**. Accordingly:

1. **Current Implementation (`MediaPicker`)**:
   - All existing verified brand/destination/service/testimonial assets live under `public/images/` and are referenced by validated relative paths (`/images/...`) or `https://` image URLs stored in MySQL (`VARCHAR(500)`).
   - Binary image blobs are **not** stored inside MySQL.
   - Local runtime file uploads are **not** saved into ephemeral container directories that would be lost across deployments.

2. **How to Add Admin Direct Image Uploads (Cloudinary / S3) Later**:
   - The database schema already stores generic `image_url` / `logo_url` / `og_image_url` URLs (`VARCHAR(500)`), requiring zero schema changes.
   - Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Hostinger environment variables.
   - Add a `requireAdminAction()`-protected signed upload API route (e.g. `src/app/api/admin/media/sign/route.ts`), whitelist `res.cloudinary.com` inside `next.config.ts` (`images.remotePatterns`), and wire an upload button into `src/components/admin/MediaPicker.tsx`.

---

## 8. Future Schema Migrations

1. Never edit an already-applied file in `database/migrations/` (doing so fails the SHA-256 checksum check).
2. Add strictly additive, timestamped/numbered migration files such as `database/migrations/002_add_example.sql`.
3. Take a full database backup before running migrations in production:
   ```bash
   npm run db:migrate:status
   npm run db:migrate
   ```
4. If a migration ever fails mid-DDL (since MySQL/MariaDB implicitly commits DDL statements), inspect the recorded status (`schema_migrations`) and partial table state before applying a recovery migration — never blindly reset or drop tables.

---

## 9. Backup and Recovery

Schedule daily automated database backups via Hostinger hPanel AND/OR cron:

```bash
mysqldump --single-transaction --routines --triggers --hex-blob \
  -h 127.0.0.1 -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" \
  > "canbroad_backup_$(date +%F).sql"
```

Recovery verification checklist:
1. Restore dump into a staging/recovery database first to verify zero constraint errors.
2. Back up `public/images/` alongside the SQL dump if any local static assets are added before migrating to external object storage.
3. Verify `npm run db:migrate:status` and `/api/health/db` after any restore.

---

## 10. Production Security Checklist

- [ ] Force HTTPS redirect across all public and `/admin` routes in Hostinger hPanel.
- [ ] Confirm `.env.local` is never committed to Git (`*.local` is gitignored) and uses a strong unique DB password.
- [ ] Provision real administrator logins with `npm run db:create-admin` and delete any temporary QA accounts.
- [ ] Confirm `/robots.txt` blocks `/admin` and `/api/admin` indexing (`Disallow: /admin`), and `/admin` sets `noindex, nofollow`.
- [ ] Verify unauthenticated requests to `/admin` redirect to `/admin/login` and `/api/admin/*` return `401`.
- [ ] Verify public users cannot query `/api/enquiries` via `GET` (`405 Method Not Allowed`) or read internal admin notes.
- [ ] Keep Hostinger OS, Node.js security patches, and `npm` dependencies up to date (`npm audit`).
- [ ] Note on `src/data/` fallback files: Legacy static data TypeScript files were retained for reference parity verification during cutover; public pages render **only** live MySQL data (or show a safe `DatabaseUnavailableNotice` if MySQL is unreachable — never silently impersonating live content with stale fallback data).
