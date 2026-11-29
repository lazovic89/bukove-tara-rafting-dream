// Arrangements (tours): detail-page helpers and the build check.
//
//   src/_data/tours.json            one entry per arrangement (card: name, price, duration, …)
//   src/_data/tourPages/<id>.json   its detail page (slug, seo, program, included, …)
//   src/_data/tourSnippets.json     texts shared by several detail pages
//
// Any list on a detail page (program steps, included, bring, notes) may contain { "use": "<snippet>" }
// instead of a text; it is replaced by that snippet from tourSnippets.json (one text or a list of texts).
import fs from "node:fs";
import path from "node:path";

/** Replaces every { use } item of a list with the snippet's text(s). */
export function expandSnippets(items, snippets, where = "list") {
  if (!Array.isArray(items)) throw new Error(`Expected a list for ${where}, got ${JSON.stringify(items)}`);
  return items.flatMap((item) => {
    if (!item || typeof item !== "object" || !("use" in item)) return [item];
    const snippet = snippets?.[item.use];
    if (snippet === undefined) throw new Error(`Unknown snippet "${item.use}" in ${where} (see src/_data/tourSnippets.json)`);
    return expandSnippets(Array.isArray(snippet) ? snippet : [snippet], snippets, `snippet "${item.use}"`);
  });
}

/** Up to `count` other tours: same category first, then the rest in tours.json order. */
export function relatedTours(tours, tour, count = 3) {
  const others = tours.filter((other) => other.id !== tour.id);
  const sameCategory = others.filter((other) => other.category === tour.category);
  const rest = others.filter((other) => other.category !== tour.category);
  return [...sameCategory, ...rest].slice(0, count);
}

/** Problems with the tour data: unknown categories, missing/orphan detail pages, unknown snippets. */
export function findTourProblems(dataDir) {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
  const tours = read("tours.json");
  const categories = read("tourCategories.json").map((category) => category.id);
  const snippets = read("tourSnippets.json");
  const pageDir = path.join(dataDir, "tourPages");
  const pageIds = fs.readdirSync(pageDir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  const tourIds = tours.map((tour) => tour.id);
  const problems = [];

  for (const tour of tours) {
    if (!categories.includes(tour.category)) {
      problems.push(`tours.json → ${tour.id}: unknown category "${tour.category}" (use one of ${categories.join(", ")})`);
    }
    if (!pageIds.includes(tour.id)) problems.push(`tours.json → ${tour.id}: no detail page src/_data/tourPages/${tour.id}.json`);
  }
  for (const id of pageIds) {
    if (!tourIds.includes(id)) problems.push(`tourPages/${id}.json: no tour with id "${id}" in tours.json`);
    const uses = [];
    collectUses(read(`tourPages/${id}.json`), uses);
    for (const use of uses) {
      if (!(use in snippets)) problems.push(`tourPages/${id}.json: unknown snippet "${use}" (see tourSnippets.json)`);
    }
  }
  return problems;
}

function collectUses(node, uses) {
  if (Array.isArray(node)) node.forEach((item) => collectUses(item, uses));
  else if (node && typeof node === "object") {
    if (typeof node.use === "string") uses.push(node.use);
    Object.values(node).forEach((value) => collectUses(value, uses));
  }
}
