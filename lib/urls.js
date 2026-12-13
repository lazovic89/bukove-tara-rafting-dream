// Page URLs. A page is identified by its key: the file name in src/_data/pages/ (e.g. "rafting"),
// or, for an arrangement's detail page, the tour id (the file name in src/_data/tourPages/).
// Its file name per language comes from that file's "slug", its folder from languages.json ("dir").
import { translate } from "./i18n.js";

/** Data of a page: src/_data/pages/<key>.json, or src/_data/tourPages/<key>.json for a tour. */
export function findPage({ pages, tourPages }, key) {
  const page = pages?.[key] ?? tourPages?.[key];
  if (!page?.slug) {
    throw new Error(`Unknown page "${key}" (expected src/_data/pages/${key}.json or src/_data/tourPages/${key}.json with a "slug")`);
  }
  return page;
}

/** Output file of a page: ("rafting", "de") → "de/tara-rafting.html", ("home", "sr") → "index.html". */
export function pageFile(data, key, lang) {
  const { languages } = data;
  const page = findPage(data, key);
  const language = languages?.[lang];
  if (!language) throw new Error(`Unknown language "${lang}" (see src/_data/languages.json)`);
  return language.dir + translate(page.slug, lang);
}

/** Root-relative URL of a page: ("rafting", "de") → "/de/tara-rafting.html", ("home", "en") → "/en/". */
export function pagePath(data, key, lang) {
  return "/" + pageFile(data, key, lang).replace(/(^|\/)index\.html$/, "$1");
}

/** Absolute URL for a root-relative path: "/en/" → "https://bukovitare.com/en/". */
export function absoluteUrl(site, urlPath) {
  if (!String(urlPath).startsWith("/")) {
    throw new Error(`Expected a path starting with "/", got ${JSON.stringify(urlPath)}`);
  }
  return site.url + urlPath;
}
