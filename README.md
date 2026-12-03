# CampusFind — Campus Lost & Found

A responsive React and Vite frontend for campus lost-and-found reports. It includes a campus landing page, dashboard, searchable lost and found listings, saved reports, item details and claim requests, keyword-based possible matches, and report forms.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Frontend demo data

Sample reports are provided on first load. Reports, saved items, claim requests, and recovery status are stored in the current browser's `localStorage`; they are not shared with other users or devices. Sample photos are bundled under `public/images` for offline reliability. Reports can optionally include a public photo URL.

The sign-in and registration forms are intentionally presentation-only until Firebase is configured. They do not authenticate users or create accounts. To connect Firebase Email/Password Authentication, add a Firebase client configuration using environment variables, initialize the Firebase app/auth client, then replace the form submit notice in `src/App.jsx` with Firebase's `createUserWithEmailAndPassword` and `signInWithEmailAndPassword` flows. Keep Firebase credentials out of source control and enforce authorization and data access rules in the backend before enabling shared item reports or claims.

## Scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — create the production build.
- `npm run lint` — run ESLint.
- `npm run preview` — preview the production build locally.
