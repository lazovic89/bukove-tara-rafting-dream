// Eleventy configuration for bukovitare.com.
//
//   src/_data/      content (JSON): texts in all languages, tours, rooms, images, SEO per page
//   src/_includes/  layout, partials and reusable components (Nunjucks macros)
//   src/pages/      one template per page; each is rendered once per language
//                   (tour.njk: once per arrangement and language)
//   _site/          build output (not committed)
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";
import { findTranslationProblems, format, translate } from "./lib/i18n.js";
import { businessJsonLd } from "./lib/seo.js";
import { expandSnippets, findTourProblems, relatedTours } from "./lib/tours.js";
import { absoluteUrl, findPage, pageFile, pagePath } from "./lib/urls.js";

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

export default function (eleventyConfig) {
  // Files published as they are.
  eleventyConfig.addPassthroughCopy({
    "src/assets": "assets",
    "src/css/styles.css": "css/styles.css",
    "src/favicon.ico": "favicon.ico",
    "src/CNAME": "CNAME",
    "src/google76c90675c35a1627.html": "google76c90675c35a1627.html", // Google Search Console verification
  });

  // Stop the build if any text in src/_data is missing a language.
  eleventyConfig.on("eleventy.before", () => {
    const problems = findTranslationProblems("src/_data");
    if (problems.length) {
      throw new Error(`Missing or invalid translations (${problems.length}):\n  ${problems.join("\n  ")}`);
    }
  });

  // Stop the build if a tour has no known category (it would appear on no page), has no detail page
  // in src/_data/tourPages/, or a detail page uses an unknown snippet (see lib/tours.js).
  eleventyConfig.on("eleventy.before", () => {
    const problems = findTourProblems("src/_data");
    if (problems.length) throw new Error(`Problems in the tour data (${problems.length}):\n  ${problems.join("\n  ")}`);
  });

  // ---------- Filters ----------
  // Inside a page, `lang` is the language being rendered; filters use it unless one is passed.

  // {{ tour.name | t }} → text in the page language;  {{ value | t("de") }} → German
  eleventyConfig.addFilter("t", function (value, lang) {
    return translate(value, lang ?? this.ctx.lang);
  });
  // {{ strings.pricePerPerson | t | fmt({ price: tour.price }) }} → "€55 / osobi"
  eleventyConfig.addFilter("fmt", (text, values) => format(text, values));
  // {{ "rafting" | pageUrl }} → "/rafting.html";  {{ "rafting" | pageUrl("de") }} → "/de/tara-rafting.html"
  eleventyConfig.addFilter("pageUrl", function (key, lang) {
    return pagePath(this.ctx, key, lang ?? this.ctx.lang);
  });
  // {% set p = pageKey | page %} → the page's data (src/_data/pages/<key>.json or tourPages/<key>.json)
  eleventyConfig.addFilter("page", function (key) {
    return findPage(this.ctx, key);
  });
  // Output file of a page, used in permalinks: "de/tara-rafting.html"
  eleventyConfig.addFilter("pageFile", function (key, lang) {
    return pageFile(this.ctx, key, lang ?? this.ctx.lang);
  });
  // {{ "/en/" | absUrl }} → "https://bukovitare.com/en/"
  eleventyConfig.addFilter("absUrl", function (urlPath) {
    return absoluteUrl(this.ctx.site, urlPath);
  });
  // {% set im = "food" | img %} → { src, alt } from src/_data/images.json
  eleventyConfig.addFilter("img", function (id) {
    const image = this.ctx.images?.[id];
    if (!image) throw new Error(`Unknown image "${id}". Add it to src/_data/images.json.`);
    return image;
  });
  // {% for tour in tours | where("category", "rafting") %} → items whose key equals the value
  eleventyConfig.addFilter("where", (items, key, value) => items.filter((item) => item[key] === value));
  // {% for item in p.included | expand %} → the list with every { "use": "…" } replaced by tourSnippets.json texts
  eleventyConfig.addFilter("expand", function (items) {
    return expandSnippets(items, this.ctx.tourSnippets);
  });
  // {% for other in tour | relatedTours %} → up to 3 other tours, same category first
  eleventyConfig.addFilter("relatedTours", function (tour, count = 3) {
    return relatedTours(this.ctx.tours, tour, count);
  });
  // {{ value | required("what it is") }} → stops the build when value is missing
  eleventyConfig.addFilter("required", (value, what) => {
    if (value === undefined || value === null || value === "") throw new Error(`Missing ${what}`);
    return value;
  });
  // JSON-LD for the home page (see lib/seo.js)
  eleventyConfig.addFilter("businessJsonLd", function (lang) {
    return businessJsonLd(this.ctx, lang ?? this.ctx.lang);
  });

  // ---------- Tailwind ----------
  // After every build, compile only the Tailwind classes that appear in the generated HTML.
  eleventyConfig.on("eleventy.after", async ({ directories }) => {
    const output = path.join(directories.output, "css", "tailwind.css");
    await execFileAsync(
      process.execPath,
      [require.resolve("tailwindcss/lib/cli.js"), "-c", path.resolve("tailwind.config.cjs"), "-o", output, "--minify"],
      { env: { ...process.env, BROWSERSLIST_IGNORE_OLD_DATA: "1" } },
    );
    console.log(`[tailwind] Wrote ${output}`);
  });
}

export const config = {
  dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
  templateFormats: ["njk"],
};
