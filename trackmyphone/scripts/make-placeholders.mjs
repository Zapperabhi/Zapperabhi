// Creates a clean SVG placeholder for every phone whose ".svg" image file is missing.
// Replace one by dropping a real image (jpg/png/webp) into public/images/... and
// updating the "image" path in the JSON file.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PUBLIC, readJSON } from "./lib.mjs";

const colors = {
  Samsung: ["#1d3fbf", "#7aa2ff"], Google: ["#1a73e8", "#34a853"], OnePlus: ["#b3001b", "#ff6a6a"],
  Xiaomi: ["#ff6900", "#ffb067"], POCO: ["#f5c400", "#ff8a00"], Motorola: ["#2b2d42", "#5c7aea"],
  iQOO: ["#0055ff", "#00c2ff"], OPPO: ["#0f7a4a", "#61d39a"], Nothing: ["#111111", "#666666"],
  Apple: ["#3a3a3c", "#a1a1aa"], vivo: ["#415fff", "#8ea2ff"], realme: ["#e0a800", "#ffe680"],
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function svg(brand, name) {
  const [a, b] = colors[brand] || ["#5b5bf6", "#ec4899"];
  const words = name.split(" ");
  const lines = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > 11) { lines.push(cur.trim()); cur = w; } else cur += " " + w; }
  lines.push(cur.trim());
  const text = lines.slice(0, 3).map((l, i) => `<text x="100" y="${210 + i * 24}" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="19" font-weight="800" fill="#fff">${esc(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 400" width="200" height="400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<radialGradient id="s" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect x="10" y="6" width="180" height="388" rx="36" fill="#1d1d1f"/>
<rect x="17" y="13" width="166" height="374" rx="30" fill="url(#g)"/>
<rect x="17" y="13" width="166" height="374" rx="30" fill="url(#s)"/>
<rect x="78" y="24" width="44" height="12" rx="6" fill="#1d1d1f"/>
<text x="100" y="176" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="700" fill="#ffffffcc" letter-spacing="3">${esc(brand.toUpperCase())}</text>
${text}
<text x="100" y="356" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="11" font-weight="600" fill="#ffffffb3">Coming soon</text>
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
