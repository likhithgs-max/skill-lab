# CampusFind — Campus Lost & Found

A responsive React and Vite application for campus lost-and-found reports. Supabase provides email/password accounts, shared reports, saved items, item claims, live report updates, and photo storage.

## Set up Supabase

1. Rotate/revoke any Supabase secret or personal access token that has been shared. Never use a `sb_secret_...` key or Supabase personal access token in this browser app.
2. In the Supabase dashboard, copy the **Project URL** and the **publishable key** (or legacy `anon` key).
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. `.env` is ignored by Git.
4. In Supabase **Authentication → Providers → Email**, enable email/password and turn off **Confirm email** if students should sign in immediately without email verification.
5. Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql). This creates the tables, row-level security policies, photo bucket, and live-update publication. Reports appear after students submit them; no sample reports are inserted.
6. Restart Vite with `npm run dev`.

If you previously ran an older schema that inserted demo reports, run [`supabase/remove_demo_reports.sql`](./supabase/remove_demo_reports.sql) once in the SQL Editor. It deletes only the exact original seed records when they have no owner and returns the rows it removed.

The database schema enables row-level security. Anyone can browse reports; authenticated users can create reports, save items, and submit claims. Only report owners can update or delete their reports. Claim contact details are visible only to the claimant and the owner of the claimed report. Item photos are uploaded to the public `item-images` bucket, with uploads restricted to the signed-in user's folder.

Supabase Auth persists the session in the browser. When email confirmation is disabled in Supabase, sign-up returns an active session immediately. If confirmation remains enabled, Supabase will require it regardless of the frontend; the app displays that configuration issue rather than bypassing provider security.

## Local development

```sh
npm install
npm run dev
```

Run `npm run build` for a production build, `npm run lint` for ESLint, or `npm run preview` to preview a build. When Supabase environment variables are absent, the app clearly indicates that backend features are unavailable instead of displaying sample reports.

## Scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — create the production build.
- `npm run lint` — run ESLint.
- `npm run preview` — preview the production build locally.
