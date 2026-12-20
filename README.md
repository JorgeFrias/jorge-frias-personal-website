<!-- Badges -->
[![Netlify Status](https://api.netlify.com/api/v1/badges/224891d2-b895-4f80-9d37-fae13d2c1a90/deploy-status?branch=main)](https://app.netlify.com/sites/sage-phoenix-3487e0/deploys)

<!-- Text -->
# jorge-frias-personal-website
A personal website for me. Built with [Astro](https://astro.build) and compiled to static pages.

## Commands
Needs Node >= 22.23.4.

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run test:visual` | Build, then compare `dist/` with the pre-migration site (pixels, visible text, URLs, bytes) |

`test:visual` uses Playwright. If Chromium is missing, run `npx playwright install chromium` once. It checks out the baseline commit (`4662d08`, override with `BASELINE_REF`) into `.visual/baseline` and writes screenshots, diffs and `report.json` to `.visual/`.

## Structure
- `src/pages/` one file per route (`index.astro`, `404.astro`, `pages/…` case studies, `photo/…` film simulations).
- `src/components/` reusable pieces (header, footer, breadcrumbs, work cards, icons).
- `src/layouts/BaseLayout.astro` shared `<head>`, header and footer.
- `src/content/projects/*.yaml` the project cards on the home page, validated by `src/content.config.ts`.
- `src/assets/` images that Astro optimises; `public/` files copied as-is (keeps old URLs working).
- `scripts/visual-test.cjs` the parity test.

## Add a project
Copy an existing file in `src/content/projects/`, edit it and put your images in `src/assets/`. The fields are `order`, `name`, `theme`, `status` (`Active` or `Closed`), `tagline`, `description`, `tags`, `shot`, optional `icon` and `wordmark`, and `links`. A new `theme` value needs a matching `.work.<theme>` style in the CSS and an entry in the `theme` enum in `src/content.config.ts`. Run `npm run build` to check the schema.

## Deploy
Netlify builds from `netlify.toml` (build command and publish directory are defined there). Pushing to `main` deploys.
