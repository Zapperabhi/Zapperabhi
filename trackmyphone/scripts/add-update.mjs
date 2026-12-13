// Add a leak / news entry to an upcoming phone's timeline.
//   npm run add-update -- <phone-id> <leak|news|official> "Title" "Details" [source-url]
import { readJSON, writeJSON, today } from "./lib.mjs";

const [id, type, title, text, source] = process.argv.slice(2);
const list = readJSON("upcoming.json", []);
const phone = list.find((u) => u.id === id);
if (!phone || !title) {
  console.log('Usage: npm run add-update -- <phone-id> <leak|news|official> "Title" "Details" [source-url]');
  console.log("Phone ids:", list.map((u) => u.id).join(", "));
  process.exit(1);
}
(phone.updates ||= []).push({ date: today(), type: type || "news", title, text: text || "", ...(source ? { source } : {}) });
writeJSON("upcoming.json", list);
console.log(`Added update to ${id}`);
