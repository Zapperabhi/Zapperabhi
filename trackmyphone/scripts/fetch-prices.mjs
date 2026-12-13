// Fetches the current price of every tracked phone from Amazon.in and Flipkart
// and appends today's prices to public/data/price-history.json.
//
//   npm run fetch-prices            -> fetch and save
//   npm run fetch-prices -- --dry   -> fetch and print only
//
// Needs "productUrl" filled in for each store in public/data/phones.json
// (the exact product page, e.g. https://www.amazon.in/dp/B0XXXXXXX).
// Stores without a productUrl are skipped.
//
// NOTE: This reads the public product pages. Stores sometimes block automated
// requests (captcha) or change their page layout; a failed store is simply
// skipped for that run. Once you have an Amazon Associates account, the
// official Product Advertising API is the more reliable source for Amazon.
import { readJSON, writeJSON, today, upsertHistory } from "./lib.mjs";

const DRY = process.argv.includes("--dry");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const toNum = (s) => Number(String(s).replace(/[^\d.]/g, ""));

async function getHtml(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9", Accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (/captcha|Robot Check|api-services-support@amazon/i.test(html.slice(0, 20000)) && !/a-price-whole/.test(html))
    throw new Error("blocked by captcha");
  return html;
}

// Price from JSON-LD <script type="application/ld+json"> blocks (works on many stores).
function fromJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, body] of blocks) {
    const m = body.match(/"price"\s*:\s*"?([\d,.]+)"?/);
    if (m) return toNum(m[1]);
  }
  return null;
}

const extractors = {
  amazon(html) {
    const core = html.match(/id="corePriceDisplay_desktop_feature_div"[\s\S]{0,4000}?class="a-price-whole">([\d,]+)/);
    if (core) return toNum(core[1]);
    const amt = html.match(/"priceAmount"\s*:\s*([\d.]+)/);
    if (amt) return toNum(amt[1]);
    const whole = html.match(/class="a-price-whole">([\d,]+)/);
    if (whole) return toNum(whole[1]);
    return fromJsonLd(html);
  },
  flipkart(html) {
    const ld = fromJsonLd(html);
    if (ld) return ld;
    const m = html.match(/"finalPrice"\s*:\s*\{[^}]*?"value"\s*:\s*(\d+)/) || html.match(/"sellingPrice"\s*:\s*\{[^}]*?"value"\s*:\s*(\d+)/);
    if (m) return toNum(m[1]);
    const r = html.match(/>₹([\d,]{4,})</);
    return r ? toNum(r[1]) : null;
  },
};

// Reject obviously wrong numbers (EMI amount, accessory, wrong variant...).
const plausible = (price, p) => price && (!p.launchPrice || (price > p.launchPrice * 0.3 && price < p.launchPrice * 2));

const phones = readJSON("phones.json", []);
const history = readJSON("price-history.json", {});
const date = today();
let saved = 0, failures = 0;

for (const p of phones) {
  const entry = { date };
  for (const store of ["amazon", "flipkart"]) {
    const url = p.stores?.[store]?.productUrl;
    if (!url) continue;
    try {
      const price = extractors[store](await getHtml(url));
      if (plausible(price, p)) entry[store] = price;
      else throw new Error(`no plausible price found (${price})`);
      console.log(`✔ ${p.id} ${store}: ₹${price}`);
    } catch (err) {
      failures++;
      console.warn(`✘ ${p.id} ${store}: ${err.message}`);
    }
    await sleep(2500 + Math.random() * 2500); // be polite
  }
  if (entry.amazon || entry.flipkart) {
    if (!DRY) upsertHistory(history, p.id, entry);
    saved++;
  }
}

if (!DRY && saved) writeJSON("price-history.json", history);
console.log(`\nDone: ${saved} phone(s) updated, ${failures} store check(s) failed${DRY ? " (dry run, nothing saved)" : ""}.`);
if (!phones.some((p) => p.stores?.amazon?.productUrl || p.stores?.flipkart?.productUrl))
  console.log("Tip: add productUrl links in public/data/phones.json so prices can be fetched.");
