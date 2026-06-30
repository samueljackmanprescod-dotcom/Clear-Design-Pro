# Clear Design — Next.js

Toronto web design agency site, built with **Next.js (App Router) + TypeScript + Tailwind**.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build (what Vercel runs)

```bash
npm run build
npm start
```

## Project structure

```
app/
  layout.tsx      # <html>, metadata, Inter font (next/font)
  page.tsx        # renders <Home/>
  globals.css     # all site styling (brand tokens + components)
components/
  Home.tsx        # the whole page; interactive bits (intro video,
                  # scroll-scrub hero, tilt cards, stacked testimonials,
                  # contact form) run in one client-side effect
public/assets/    # videos + posters (served at /assets/...)
legacy/index.html # the original single-file static site (backup, unused)
```

## Deploying to Vercel

1. Push this folder to a GitHub repo.
2. On https://vercel.com → **New Project** → import the repo.
3. Vercel auto-detects Next.js — no settings needed. Click **Deploy**.

The contact form posts to **FormSubmit** and emails submissions to
`samueljackmanprescod@gmail.com`. Remember the one-time activation email the
first time the form is used in production. (To change the address, edit
`ENDPOINT` in `components/Home.tsx`.)

## Notes

- Tailwind is configured (Preflight disabled so it can't override the custom
  CSS). Utility classes are available for future shadcn-style components.
- `reactStrictMode` is off so the imperative scroll/video animations attach
  their listeners once in development.
