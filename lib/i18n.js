// Translation helpers.
//
// Every user-facing text in src/_data is one of:
//   - a plain string or number: the same in every language ("Bukovi Tare", "82 km", "WhatsApp")
//   - a translation object with one entry per language:
//       { "sr": "Rezervišite", "en": "Book now", "de": "Jetzt buchen", "hu": "Foglalás", "pl": "Zarezerwuj" }
// An object counts as a translation object when its "sr" value is a string.
import fs from "node:fs";
import path from "node:path";

export function isTranslation(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) && typeof value.sr === "string";
}

/** Text of `value` in `lang`. Throws when the value or its translation is missing. */
export function translate(value, lang) {
  if (!lang) throw new Error("No page language to translate into.");
  if (typeof value === "string" || typeof value === "number") return value;
  if (isTranslation(value)) {
    const text = value[lang];
    if (typeof text !== "string" || text.trim() === "") {
      throw new Error(`Missing "${lang}" translation for ${JSON.stringify(value.sr)}`);
    }
    return text;
  }
  if (value === undefined || value === null) {
    throw new Error(`Missing text (got ${value}). Check the data path used in the template.`);
  }
  throw new Error(`Expected a text or a translation object, got ${JSON.stringify(value).slice(0, 200)}`);
}

/** Fills {name} placeholders: format("€{price} / osobi", { price: 55 }) → "€55 / osobi". */
export function format(text, values = {}) {
  return String(text).replace(/\{(\w+)\}/g, (match, key) => {
    if (!(key in values)) throw new Error(`No value for placeholder {${key}} in ${JSON.stringify(text)}`);
    return String(values[key]);
  });
}

/**
 * Checks every translation object in the data folder: each language from languages.json
 * must be present and non-empty, and no other keys are allowed. Returns a list of problems.
 */
export function findTranslationProblems(dataDir) {
  const languages = Object.keys(JSON.parse(fs.readFileSync(path.join(dataDir, "languages.json"), "utf8")));
  const problems = [];
  for (const file of listJsonFiles(dataDir)) {
    const rel = path.relative(dataDir, file).split(path.sep).join("/");
    let data;
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
      problems.push(`${rel}: invalid JSON (${e.message})`);
      continue;
    }
    walk(data, "", (node, where) => {
      for (const lang of languages) {
        if (typeof node[lang] !== "string" || node[lang].trim() === "") {
          problems.push(`${rel} → ${where}: missing "${lang}" for ${JSON.stringify(node.sr)}`);
        }
      }
      for (const key of Object.keys(node)) {
        if (!languages.includes(key)) problems.push(`${rel} → ${where}: unknown language "${key}"`);
      }
    });
  }
  return problems;
}

function walk(node, where, onTranslation) {
  if (isTranslation(node)) {
    onTranslation(node, where || "(root)");
  } else if (Array.isArray(node)) {
    node.forEach((item, i) => walk(item, `${where}[${i}]`, onTranslation));
  } else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) walk(value, where ? `${where}.${key}` : key, onTranslation);
  }
}

function listJsonFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listJsonFiles(full);
    return entry.name.endsWith(".json") ? [full] : [];
  });
}
