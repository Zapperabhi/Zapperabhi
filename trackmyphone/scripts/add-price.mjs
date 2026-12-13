// Add a price by hand (useful if a store blocks the automatic fetch).
//   npm run add-price -- <phone-id> <amazon|flipkart> <price> [YYYY-MM-DD]
//   npm run add-price -- google-pixel-9a flipkart 41999
import { readJSON, writeJSON, today, upsertHistory } from "./lib.mjs";

const [id, store, priceArg, date = today()] = process.argv.slice(2);
const phones = readJSON("phones.json", []);
if (!id || !["amazon", "flipkart"].includes(store) || !Number(priceArg)) {
  console.log("Usage: npm run add-price -- <phone-id> <amazon|flipkart> <price> [YYYY-MM-DD]");
  console.log("Phone ids:", phones.map((p) => p.id).join(", "));
  process.exit(1);
}
if (!phones.find((p) => p.id === id)) { console.error(`Unknown phone id "${id}"`); process.exit(1); }
const history = readJSON("price-history.json", {});
const existing = (history[id] || []).find((p) => p.date === date && !p.demo) || { date };
upsertHistory(history, id, { ...existing, [store]: Number(priceArg) });
writeJSON("price-history.json", history);
console.log(`Saved ${id} ${store} ₹${priceArg} on ${date}`);
