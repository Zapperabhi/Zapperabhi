// Creates a simple SVG placeholder for every phone whose image file is missing.
// Replace a placeholder by dropping a real image (jpg/png/webp) into public/images/...
// and updating the "image" path in the JSON file.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PUBLIC, readJSON } from "./lib.mjs";

const colors = {
  Samsung: ["#1428a0", "#4f7cff"], Google: ["#34a853", "#4285f4"], OnePlus: ["#eb0028", "#ff6a6a"],
  Xiaomi: ["#ff6900", "#ffb067"], POCO: ["#f5c400", "#ff8a00"], Motorola: ["#2b2d42", "#5c7aea"],
  iQOO: ["#0055ff", "#00c2ff"], OPPO: ["#1f8a4c", "#61d39a"], Nothing: ["#111111", "#666666"],
  Apple: ["#333333", "#a1a1aa"], vivo: ["#415fff", "#8ea2ff"], Realme: ["#f7c600", "#ffe680"],
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function svg(brand, name) {
  const [a, b] = colors[brand] || ["#4f46e5", "#06b6d4"];
  const words = name.split(" ");
  const lines = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > 12) { lines.push(cur.trim()); cur = w; } else cur += " " + w; }
  lines.push(cur.trim());
  const text = lines.slice(0, 3).map((l, i) => `<text x="100" y="${168 + i * 20}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="16" font-weight="700" fill="#fff">${esc(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 400" width="200" height="400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect x="8" y="8" width="184" height="384" rx="34" fill="#0f172a"/>
<rect x="16" y="16" width="168" height="368" rx="27" fill="url(#g)"/>
<circle cx="100" cy="34" r="6" fill="#0f172a"/>
<text x="100" y="140" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="600" fill="#ffffffcc" letter-spacing="2">${esc(brand.toUpperCase())}</text>
${text}
<text x="100" y="350" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="10" fill="#ffffff99">image placeholder</text>
</svg>`;
}

let n = 0;
for (const p of [...readJSON("phones.json", []), ...readJSON("upcoming.json", [])]) {
  if (!p.image || !p.image.endsWith(".svg")) continue;
  const file = join(PUBLIC, p.image);
  if (existsSync(file)) continue;
  writeFileSync(file, svg(p.brand, p.name.replace(new RegExp("^" + p.brand + "\\s+", "i"), "")));
  n++;
}
console.log(`Created ${n} placeholder image(s).`);
