# Wedding API

Node.js 24, Express 5, Sequelize 6 and PostgreSQL. This is a separate service from the Vite frontend. It can use the existing Supabase PostgreSQL database via a direct or session-pool connection.

## Local checks

Run npm ci, then npm test. Tests use isolated temporary PostgreSQL with a restricted login and do not read .env. Run npm run demo for an empty local instance with a sample invitation. It prints the URL and temporary admin password. Changes disappear on shutdown. Start the sibling wedding-frontend Vite app separately with npm run dev.

## Persistent database and cutover

1. Back up PostgreSQL and export any unsynced data from the old admin panel before switching. The frontend clears the old local guest cache. Compare public.guests with schema.sql, especially members (JSONB). Test on a staging copy. Stop old writers for cutover.
2. Run schema.sql as the table owner with role creation privileges in the SQL editor or with psql -v ON_ERROR_STOP=1 -f schema.sql. The transaction creates missing tables and columns, preserves guests and tracking history, creates unique invitation tokens, removes the four old public policies and revokes browser grants. It also sets up the wedding_api group role. Check for any other grants, exposed views or functions in your deployment.
3. Create a dedicated login with a generated password using the database console or psql. For example, in psql run the following, entering the password at the prompt.

```sql
CREATE ROLE wedding_app LOGIN INHERIT;
GRANT wedding_api TO wedding_app;
\password wedding_app
```

4. Copy .env.example to .env or supply environment variables in your hosting platform. Use the dedicated login in DATABASE_URL, URL-encode its password, and set APP_ORIGIN without a trailing slash. Generate independent ADMIN_PASSWORD and SESSION_SECRET values with two runs of openssl rand -hex 32. The shared admin password replaces the old PIN. Store these secrets outside version control.
5. Set NODE_ENV=production, use an HTTPS origin and a database URL with sslmode=verify-full. Configure the provider CA if needed. Use a trusted TLS reverse proxy for /api, set TRUST_PROXY_HOPS to the actual number of trusted hops, and prevent direct access that could spoof forwarded headers. Set HOST to the deployment interface if loopback is unsuitable. Use npm ci --omit=dev and npm start. Rate limits are per process, so use a shared gateway limit for multiple replicas.
6. Deploy the frontend with the /api proxy. Confirm anonymous roles cannot read or write guests or wedding_sessions. Check login, invitation lookup, RSVP and logout. Redistribute links from the admin panel. The old sent/opened timestamps describe previous deliveries. ALLOW_LEGACY_LINKS=true temporarily accepts old codes and UUIDs that previous browsers may have downloaded. Leave it false unless accepting that risk. Remove old static builds and rotate previously published Caballeros answers if confidentiality matters.

## Access model

- POST /api/login creates an HttpOnly SameSite=Strict PostgreSQL session with a four-hour cookie. POST /api/logout destroys it. Admin list/create and sent/delete routes are under /api/admin/guests.
- POST /api/invite, /api/invite/open and /api/invite/rsvp accept a token in the JSON body. A bearer link authorizes one invitation. Only attendance and the guest message are editable. The server enforces the original January 4, 2027 midnight Colombia cutoff. Keep the frontend date in sync.
- GET /api/board exposes progress. POST /api/board/:id validates the challenge before returning a letter or allowing acceptance in that session. Challenge answers are a game mechanic and never grant admin access. Keep this repository private.
- Do not log bodies, cookies, credentials or invitation tokens. To invalidate sessions after credential compromise, rotate both secrets and clear the wedding_sessions table. The Sequelize uuid override pins a patched CommonJS-compatible dependency.

## Backend structure

app.js configures Express and session middleware. routes/api.js mounts the auth, admin, invitation and board routers. Each router applies its access rules before passing requests to controllers. Controllers validate inputs and shape HTTP responses. Services own persistence and transactions. services/attendance.js checks a proposed RSVP against the locked invitation without depending on Express or Sequelize.

Run npm test to exercise attendance rules and the API against temporary PostgreSQL.
