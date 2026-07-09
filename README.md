# School Platform

A Next.js + TypeScript + Tailwind CSS project with Supabase for the database
and user login (email/password), ready to deploy on Vercel.

## 1. Install dependencies (one-time, needs internet)

Open Terminal, go to this folder, and run:

```bash
npm install
```

## 2. Connect Supabase

1. Go to https://supabase.com and create a free account and a new project.
2. In your project, go to **Project Settings -> API**.
3. Copy the **Project URL** and the **anon public** key.
4. Open the `.env.local` file in this folder and paste them in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

5. Save the file.

## 3. Run it locally

```bash
npm run dev
```

Then open http://localhost:3000 in your browser. You should be able to sign
up with an email/password and log in.

## 4. Deploy to Vercel

1. Push this folder to a GitHub repository (Vercel deploys from GitHub).
2. Go to https://vercel.com, sign in, and click **Add New -> Project**.
3. Import your GitHub repo.
4. In the "Environment Variables" step, add the same two values from your
   `.env.local` file: `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Click **Deploy**.

## Project structure

- `src/app/page.tsx` — home page (shows login state)
- `src/app/login`, `src/app/signup` — login and sign-up forms
- `src/utils/supabase` — Supabase connection helpers (browser, server, session refresh)
- `src/middleware.ts` — keeps users logged in across pages
- `.env.local` — your private Supabase keys (never committed to git)
