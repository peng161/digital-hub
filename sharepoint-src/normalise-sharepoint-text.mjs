import fs from "node:fs";
import path from "node:path";

const roots = ["app", "public", "sharepoint-src"];
const extensions = new Set([".tsx", ".ts", ".html", ".aspx", ".js", ".css", ".txt"]);
const replacements = new Map([
  ["\u00b7", " / "],
  ["\u2013", "-"],
  ["\u2014", "-"],
  ["\u2018", "'"],
  ["\u2019", "'"],
  ["\u201c", '"'],
  ["\u201d", '"'],
  ["\u2026", "..."],
  ["\u2191", ""],
  ["\u2212", "-"],
  ["\u2318", "Ctrl"],
]);

function normalise(text) {
  for (const [from, to] of replacements) text = text.split(from).join(to);
  return text;
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (extensions.has(path.extname(file))) {
      const before = fs.readFileSync(file, "utf8");
      const after = normalise(before);
      if (after !== before) fs.writeFileSync(file, after, "utf8");
    }
  }
}

for (const root of roots) if (fs.existsSync(root)) walk(root);
