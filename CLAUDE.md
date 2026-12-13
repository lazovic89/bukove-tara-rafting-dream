# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Marketing website for the Bukovi Tare rafting camp (bukovitare.com), built with **Eleventy 3** (Nunjucks templates) and Tailwind 3. Five languages: Serbian (default, site root), English, German, Hungarian, Polish. No backend — the build output in `_site/` is a static site.

## Development

One-time setup in the repository root: `npm install`.

- `npm start` — dev server with live reload at http://localhost:8080
- `npm run build` — builds the whole site into `_site/` (35 pages + 60 tour detail pages + 404, `sitemap.xml`, `robots.txt`, `css/tailwind.css`). Output is deterministic.
- `npm run images` — resizes/recompresses JPEGs in `src/assets/` in place (long edge 1600px, hero 1920px). Run after adding new photos; already-optimized files are skipped.

`_site/` is generated and not committed. `old-site-images/` holds the originals downloaded from the old WordPress site that used to run on the same domain; it is outside `src/` and not published — copy a photo into `src/assets/images/` to use it. Deployment: `.github/workflows/deploy.yml` builds on every push to the `main` branch (or a manual run) and publishes `_site/` to the `gh-pages` branch, which GitHub Pages serves. `CNAME` is copied from `src/`.

## Structure

```
eleventy.config.js   filters, passthrough copy, translation check, Tailwind compile
lib/                 i18n.js (t, fmt, translation check) · urls.js (page URLs) · seo.js (JSON-LD) · tours.js (snippets, related tours, tour check)
tailwind.config.cjs  Tailwind theme (HSL tokens); scans _site/**/*.html
scripts/             optimize-images.js
src/_data/           ALL CONTENT (JSON) — see below
src/_includes/       layouts/base.njk · partials/ (gtm, seo-head, header, footer) · components/ (macros)
src/pages/           one template per page, rendered once per language; tour.njk once per tour and language
src/404.njk  src/sitemap.njk  src/robots.njk
src/assets/ src/css/styles.css favicon.ico CNAME google…html   copied as-is
```

## Content (`src/_data/`)

| File | Content |
|---|---|
| `site.json` | Business facts: URL, name, phone, email, address, GPS, map links, social links, Google tag id, nav order |
| `languages.json` | Languages: label, name, folder (`dir`), OG locale, hreflang codes (`sr` also serves `bs`, `hr`) |
| `strings.json` | Shared UI text (buttons, footer, price formats, CTA band) |
| `images.json` | Image library: id → `{ src, alt }`. Content refers to images by id |
| `icons.json` | SVG markup of each icon (used by the `icon` macro) |
| `tours.json` | All arrangements (`category`, price, duration, distance or place, `featured`) — feeds the tour cards on the rafting page (category `rafting`) and the all-tours page, the detail pages and the JSON-LD offers |
| `tourPages/<tour id>.json` | Detail page of each arrangement: `slug`, `seo`, `hero.image`, optional `intro`, `program` (list of days, each `{ steps: [...] }`; "Dan 1/Day 1…" headings appear when there are 2+ days), `included`, `bring`, `notes`, optional `addons` (`{ name, price }`), `gallery`. The build fails if a tour has no detail page or vice versa |
| `tourSnippets.json` | Texts shared by several detail pages (the rafting day, Velenići trip, Sutjeska steps, included items, what-to-bring lists, notes, child discount…). Any list in a detail page may contain `{ "use": "<snippet>" }`; it is replaced by that snippet (one text or a list). Edit a snippet once and every tour using it changes |
| `tourCategories.json` | Tour categories in display order (rafting, canyoning, photo-safari, hiking): title, `icon`, intro text, optional own `page`. Also shown as the activity links on the home page. The build fails if a tour has an unknown category |
| `rooms.json`, `amenities.json` | Accommodation units and their amenity labels |
| `testimonials.json` | Guest reviews |
| `pages/<key>.json` | One per page (the home page's `packages.tours` lists the tour ids shown under "Izaberite savršen paket"): `slug` (file name per language), `nav` label, `seo` (title, description, optional image/imageAlt), then the page's section texts |

**Translations are inline:** any text is either a plain string (same in all languages, e.g. `"82 km"`, `"WhatsApp"`) or an object `{ "sr": …, "en": …, "de": …, "hu": …, "pl": … }`. The build fails and lists the file + JSON path of every translation object missing a language. Style notes: DE formal "Sie"; HU formal "Ön", no suffixes on "Bukovi Tare"; PL informal "ty", "baza raftingowa" = camp; prices EN "€55", DE/HU/PL "55 €". Serbian uses Latin script and Serbian page/nav naming ("Smještaj", "O nama").

Prices are numbers (`tours.json` `price`, `rooms.json` `priceKM`/`priceEUR`) formatted with per-language patterns in `strings.json` (`pricePerPerson`, `pricePerNight`). The JSON-LD `priceRange` is computed from them.

## Templates

- Every page template in `src/pages/` only sets `pageKey`; `pages.11tydata.json` paginates it over `languages` (alias `lang`) and sets the permalink from the page's `slug`. URLs are unchanged from the old site (`/rafting.html`, `/de/tara-rafting.html`, `/en/` …) — keep `.html` names; they are indexed.
- Filters: `| t` (text in the page language, or `| t("de")`), `| fmt({…})` (placeholders), `"rafting" | pageUrl` / `pageUrl("de")` (a tour id works too: `tour.id | pageUrl`), `pageKey | page` (page data from `pages/` or `tourPages/`), `| absUrl`, `"food" | img` (→ `{src, alt}`), `tours | where("category", "rafting")`, `list | expand` (resolves `{ use }` snippets), `tour | relatedTours`, `| required("…")`.
- **Tour detail pages:** `src/pages/tour.njk` + `tour.11tydata.js` paginate over tours × languages (sets `tour`, `lang`, `pageKey` = tour id, `navKey` = menu item to highlight). Tour cards link to them ("Detalji aranžmana"); booking goes through the page's sidebar button → contact. Adding an arrangement: add it to `tours.json`, create `tourPages/<id>.json` (reuse snippets), register its images — nav, sitemap, JSON-LD and cards follow.
- Components are Nunjucks macros in `src/_includes/components/`; import them **with context** (`{% from "components/tour-card.njk" import tourCard with context %}`), otherwise `t` has no language. Main ones: `pageHero`/`homeHero`, `splitSection` (text + photo; `{% call %}` for a custom text column), `sectionHeading` (optional `eyebrow` label), `tourCard` (`showCategory` for mixed lists), `videoEmbed` (YouTube poster + play button; the player loads from youtube-nocookie.com only on click), `roomCard`, `featureCard`, `iconList`, `gallery`, `ctaBand`, `icon`.
- Adding a page: create `src/_data/pages/<key>.json` (slug, nav, seo, hero, …), `src/pages/<key>.njk` with `pageKey: <key>`, and add the key to `site.json` → `nav` (nav, footer and sitemap follow).
- Images: put the file in `src/assets/images/`, register it in `images.json` with alt text in all languages, reference it by id. Hero images get `fetchpriority="high"`, all others `loading="lazy"`.

**Styling:** `src/css/styles.css` holds the HSL design tokens and component classes (`.btn-accent`, `.card`, `.lang-switch`, …); `css/tailwind.css` is compiled after each build from the classes used in `_site`. Do not reintroduce the Tailwind CDN. Colors: primary river blue `207 65% 31%`, secondary forest green `142 40% 35%`, accent amber `30 90% 55%`.

**JavaScript:** minimal — mobile menu toggle (header partial), closing the language dropdown (base layout), GLightbox (self-hosted in `src/assets/vendor/glightbox/`, v3.3.0), loaded only on pages whose JSON has a `gallery`.

## SEO (generated — keep it intact)

`partials/seo-head.njk` writes, for every page and language: title, meta description, canonical, `hreflang` alternates for all languages (+ `bs`/`hr` → Serbian, `x-default` → English), Open Graph (`og:image` = the page's hero image unless `seo.image` is set) and Twitter card. Home pages also get schema.org JSON-LD (`LodgingBusiness`, built in `lib/seo.js` from `site.json`, `tours.json`, `rooms.json`). `sitemap.xml` (menu pages + tour detail pages, with `xhtml:link` alternates) and `robots.txt` are generated; `404.html` is `noindex`.

## Google tag (GTM-P29BR526)

Lives only in `src/_includes/partials/gtm.njk` (id in `site.json`), included right after `<head>` by `base.njk` and `404.njk`. Never paste the tag anywhere else.
