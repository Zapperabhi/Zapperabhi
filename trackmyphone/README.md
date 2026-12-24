# Track My Phone

A simple, fast website with two sections:

1. **Upcoming & Leaked Phones** – launch dates, leaked specs, expected India price, a news/leak timeline, and images, YouTube videos and tweets added by link.
2. **Price Tracker** – popular phones (₹20k–₹80k) with Amazon and Flipkart prices, a price-history graph, the change vs. one week earlier, brand filters and buy links.

The whole site is plain HTML/CSS/JS plus JSON data files. There is no database or server to run, and everything lives in this folder on your computer.

---

## Folder layout

```
trackmyphone/
├─ public/                 ← THE WEBSITE (this folder is what gets hosted)
│  ├─ index.html           Home page
│  ├─ upcoming.html        Upcoming phones list
│  ├─ upcoming-phone.html  One upcoming phone (?id=...)
│  ├─ prices.html          Price tracker list (brand filter, sorting)
│  ├─ price-phone.html     One phone: graph + buy links (?id=...)
│  ├─ data/                ← ALL CONTENT IS HERE (edit these files)
│  │  ├─ site.json             site name + affiliate IDs (empty for now)
│  │  ├─ founders.json         the three founders: X handle, photo, short bio
│  │  ├─ upcoming.json         upcoming phones (Jan 2027), specs, leaks, media
│  │  ├─ phones.json           price-tracked phones, segment (under-30k/50k/80k), specs, store links
│  │  └─ price-history.json    price points (launch + reported prices, then fetched prices)
│  ├─ images/
│  │  ├─ logo.svg, logo-mark.svg, favicon.svg   the Track My Phone logo
│  │  ├─ founders/         founders' X profile photos
│  │  ├─ phones/           images for price-tracked phones
│  │  ├─ upcoming/         images for upcoming phones
│  │  └─ media/            leaked renders / extra photos
│  ├─ assets/css/style.css colours & design (tokens at the top)
│  ├─ assets/js/           page scripts
│  └─ _headers             Cloudflare caching rules
└─ scripts/                helper commands (see below)
```

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
cd trackmyphone
npm run dev
```

Then open http://localhost:8080. Opening the HTML file directly (double-click) won't load the data because browsers block that, so use `npm run dev`.

## Everyday editing

| What you want | How |
|---|---|
| Add a leak/news item | `npm run add-update -- iqoo-16 leak "Title" "Details" https://source-link` |
| Add a YouTube video | `npm run add-media -- iqoo-16 https://www.youtube.com/watch?v=XXXX "Caption"` |
| Add a tweet / X post | `npm run add-media -- iqoo-16 https://x.com/user/status/123` |
| Add an image | put it in `public/images/media/`, then `npm run add-media -- iqoo-16 images/media/file.jpg "Leaked render"` |
| Change specs, price, status, launch date | edit `public/data/upcoming.json` |
| Add a new upcoming phone | copy one block in `upcoming.json`, change `id` (lowercase-with-dashes) and fields |
| Add a phone to the price tracker | copy one block in `phones.json`, set `"segment"` to `under-30k`, `under-50k` or `under-80k`, add its image (or run `npm run placeholders`) |
| Change a founder's bio or photo | edit `public/data/founders.json` / replace the file in `public/images/founders/` |
| Replace a placeholder image | put `xyz.jpg` in `public/images/phones/` and set `"image": "images/phones/xyz.jpg"` |
| Add a price by hand | `npm run add-price -- google-pixel-9a flipkart 41999` |

Upcoming-phone `status` values are `rumored`, `teased`, `confirmed` and `launched`.

## Price tracking (every 2 days)

1. In `public/data/phones.json`, fill in `productUrl` for each store with the **exact product page** (for example `https://www.amazon.in/dp/B0XXXXXXX` or the Flipkart product page link). The **Buy** buttons also use these links. If a link is empty, the button falls back to a store search.
2. Run `npm run fetch-prices` (or `npm run fetch-prices -- --dry` to only print the prices).
3. The prices for today are added to `price-history.json` next to the launch and reported prices that are already there, and the graph shows each store as its own line.

**Automatic run:** `.github/workflows/fetch-prices.yml` runs the fetch on GitHub every 2 days and commits the new prices, and Cloudflare then redeploys the site. You can also run it from the GitHub **Actions** tab with **Run workflow**.

**Important:** Amazon and Flipkart sometimes block automated requests, especially from cloud servers like GitHub's. A blocked store is skipped for that run and the error is printed. If GitHub runs keep getting blocked, use one of these:
- run `npm run fetch-prices` from your own PC every 2 days (Windows Task Scheduler or a cron job), then push the changes; or
- once you join **Amazon Associates**, switch Amazon to the official Product Advertising API, which is the reliable, allowed way to get prices.

## Affiliate links (later)

Open `public/data/site.json` and fill in `amazonTag` (for example `yourtag-21`) and `flipkartAffid`. Every Buy button picks them up automatically, so no other change is needed.

## Hosting on Cloudflare Pages (free)

**Option A: from GitHub, with automatic deploys (recommended)**
1. Push this repository to GitHub.
2. Go to Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, and pick the repository.
3. Use these build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `trackmyphone/public`
   - Production branch: the branch you want live (for example `main`)
4. Click **Save and Deploy**. You get a `*.pages.dev` address.
5. **Custom domain:** in the Pages project go to **Custom domains** → **Set up a domain** (for example `trackmyphone.in`). If the domain's DNS is on Cloudflare, the record is created for you. Otherwise add the CNAME that Cloudflare shows at your domain registrar.
6. Recommended settings for the domain (Cloudflare dashboard → your domain):
   - **SSL/TLS** → mode **Full**, and turn on **Always Use HTTPS**
   - **Speed → Optimization**: turn on Brotli (usually on by default)
   - Caching for the site is already handled by `public/_headers`

Every push (including the price bot's commits) now redeploys the site.

**Option B: upload from your PC (no GitHub)**
```bash
npx wrangler pages deploy trackmyphone/public --project-name trackmyphone
```
The first run asks you to log in to Cloudflare in the browser.
