// Add a YouTube video, a tweet/X post, an image or a link to an upcoming phone.
//   npm run add-media -- <phone-id> <url-or-image-path> ["caption"]
// Examples:
//   npm run add-media -- iqoo-16 https://www.youtube.com/watch?v=abc123 "Hands-on leak"
//   npm run add-media -- iqoo-16 https://x.com/someone/status/1234567890
//   npm run add-media -- iqoo-16 images/media/iqoo-16-render.jpg "Leaked render"
import { readJSON, writeJSON } from "./lib.mjs";

const [id, ref, caption] = process.argv.slice(2);
const list = readJSON("upcoming.json", []);
const phone = list.find((u) => u.id === id);
if (!phone || !ref) {
  console.log('Usage: npm run add-media -- <phone-id> <url-or-image-path> ["caption"]');
  console.log("Phone ids:", list.map((u) => u.id).join(", "));
  process.exit(1);
}
let item;
if (/youtu\.?be/.test(ref)) item = { type: "youtube", url: ref };
else if (/(twitter|x)\.com\/.+\/status\//.test(ref)) item = { type: "tweet", url: ref };
else if (/^https?:/.test(ref)) item = { type: "link", url: ref };
else item = { type: "image", src: ref.replace(/^public\//, "") };
if (caption) item.caption = caption;
(phone.media ||= []).push(item);
writeJSON("upcoming.json", list);
console.log(`Added ${item.type} to ${id}`);
