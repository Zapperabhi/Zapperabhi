// Fills price-history.json with DEMO data (marked "demo": true) so the graphs
// have something to show before real price checks start. Phones that already
// have real data are not touched. Real prices automatically remove demo points.
import { readJSON, writeJSON, upsertHistory } from "./lib.mjs";

const phones = readJSON("phones.json", []);
const history = readJSON("price-history.json", {});
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

for (const p of phones) {
  if ((history[p.id] || []).some((x) => !x.demo)) continue;
  history[p.id] = [];
  let price = p.launchPrice;
  const start = new Date(); start.setDate(start.getDate() - 90);
  for (let d = 0; d <= 90; d += 2) {
    const date = new Date(start); date.setDate(start.getDate() + d);
    if (rand() < 0.18) price *= 1 - rand() * 0.05;          // occasional drop
    else if (rand() < 0.08) price *= 1 + rand() * 0.03;     // occasional rise
    price = Math.max(price, p.launchPrice * 0.7);
    const amazon = Math.round((price * (1 + (rand() - 0.5) * 0.03)) / 100) * 100 - 1;
    const flipkart = Math.round((price * (1 + (rand() - 0.5) * 0.03)) / 100) * 100 - 1;
    upsertHistory(history, p.id, { date: date.toISOString().slice(0, 10), amazon, flipkart, demo: true });
  }
}
writeJSON("price-history.json", history);
console.log("Demo history written for", Object.keys(history).length, "phones.");
