# embra7e.com

Personal site for peripheral reviews and notes. Live at [embra7e.com](https://embra7e.com).

Next.js 16 · Tailwind v4 · MDX · Vercel

## Develop

```bash
npm install
npm run dev     # localhost:3000
npm run build   # production build + type check
```

Pushing to `master` deploys to Vercel. DNS is managed at Squarespace and points at Vercel.

## Articles

One MDX file per article in `content/articles/<slug>.mdx`. The filename is the URL slug.

```yaml
---
title: "Article Title"
date: "2026-05-18"
description: "Short summary."      # list + OG metadata
tags: ["peripherals", "review"]
coverImage: "/media/articles/<slug>/cover.jpg"
accentColor: "#5E81AC"             # optional
wip: true                          # optional, shows a WIP badge
updated: "2026-06-01"              # optional, otherwise taken from git log
---
```

Media goes in `public/media/articles/<slug>/`. Images open in a lightbox automatically, and `##`/`###` headings build the table of contents.

Before committing images, compress them and strip EXIF (phone photos contain GPS):

```bash
exiftool -all= -overwrite_original <file>
```

## Glasspad chart

`/glasspads` shows the latest published version of the chart. Edit it at `/glasspads/edit`, which requires signing in with the GitHub account set in `lib/editor-auth.ts`.

Each publish writes a new JSON file to Vercel Blob, so older versions can be loaded again from the editor. `content/glasspads.json` is the original chart, used when no Blob store is connected or storage is down during a build.

Production setup:

- A public Blob store connected to the project
- A GitHub OAuth app with the callback URL `https://www.embra7e.com/api/editor/callback`
- `EDITOR_GITHUB_CLIENT_ID` and `EDITOR_GITHUB_CLIENT_SECRET` in the Vercel environment variables

Without those, `npm run dev` allows editing from `localhost` only and saves to `.glasspads/`, which is not committed and does not affect the live site.

## Where things live

| What | File |
| --- | --- |
| Theme tokens | `app/globals.css` |
| Social links | `components/Socials.tsx` |
| MDX element mapping | `mdx-components.tsx` |
| Security headers | `next.config.ts` |
| Crawler rules (blocks AI crawlers) | `public/robots.txt` |
| Sitemap | `app/sitemap.ts` |
