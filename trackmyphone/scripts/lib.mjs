// Shared helpers for the Track My Phone scripts (Node 18+, no dependencies).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PUBLIC = join(ROOT, "public");
export const DATA = join(PUBLIC, "data");

export const readJSON = (file, fallback) =>
  existsSync(join(DATA, file)) ? JSON.parse(readFileSync(join(DATA, file), "utf8")) : fallback;
export const writeJSON = (file, obj) =>
  writeFileSync(join(DATA, file), JSON.stringify(obj, null, 2) + "\n");

export const today = () => new Date().toISOString().slice(0, 10);

// Insert/replace the entry for `date` in a phone's history, keep it sorted.
// The first real price for a phone removes all demo entries.
export function upsertHistory(history, id, entry) {
  let h = history[id] || [];
  if (!entry.demo) h = h.filter((p) => !p.demo);
  h = h.filter((p) => p.date !== entry.date);
  h.push(entry);
  h.sort((a, b) => a.date.localeCompare(b.date));
  history[id] = h;
}
