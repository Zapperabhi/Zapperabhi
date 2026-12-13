/* Track My Phone — shared helpers used by every page. */
const TMP = (() => {
  const cache = {};

  async function loadJSON(path) {
    if (!cache[path]) {
      cache[path] = fetch(path, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${path}`);
        return r.json();
      });
    }
    return cache[path];
  }

  const inr = (n) =>
    n == null || isNaN(n) ? "—" : "₹" + Math.round(n).toLocaleString("en-IN");

  const fmtDate = (d) =>
    new Date(d + (String(d).length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    });

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const param = (k) => new URLSearchParams(location.search).get(k);

  /* ---------- Buy links ----------
     If a store has a direct productUrl it is used, otherwise a search URL.
     Affiliate IDs come from data/site.json → affiliate. Leave them empty for now. */
  function buyUrl(store, phone, site) {
    const s = (phone.stores || {})[store] || {};
    const q = encodeURIComponent(`${phone.brand} ${phone.name} ${phone.variant || ""}`.trim());
    let url = s.productUrl || (store === "amazon"
      ? `https://www.amazon.in/s?k=${q}`
      : `https://www.flipkart.com/search?q=${q}`);
    const aff = (site && site.affiliate) || {};
    try {
      const u = new URL(url);
      if (store === "amazon" && aff.amazonTag) u.searchParams.set("tag", aff.amazonTag);
      if (store === "flipkart" && aff.flipkartAffid) u.searchParams.set("affid", aff.flipkartAffid);
      url = u.toString();
    } catch (_) { /* keep raw url */ }
    return url;
  }

  /* ---------- Price maths ---------- */
  // history: [{date:"YYYY-MM-DD", amazon:123, flipkart:456, demo:true}]
  const bestOf = (p) => {
    const vals = ["amazon", "flipkart"].map((k) => p[k]).filter((v) => typeof v === "number");
    return vals.length ? Math.min(...vals) : null;
  };

  function priceSummary(history) {
    const h = (history || []).filter((p) => bestOf(p) != null);
    if (!h.length) return null;
    const last = h[h.length - 1];
    const lastDate = new Date(last.date);
    const weekAgo = new Date(lastDate); weekAgo.setDate(weekAgo.getDate() - 7);
    // newest point that is at least 7 days older than the latest point
    let ref = null;
    for (let i = h.length - 1; i >= 0; i--) {
      if (new Date(h[i].date) <= weekAgo) { ref = h[i]; break; }
    }
    if (!ref) ref = h[0];
    const current = bestOf(last);
    const prev = bestOf(ref);
    const all = h.map(bestOf);
    return {
      current, last,
      weekChange: current - prev,
      weekChangePct: prev ? ((current - prev) / prev) * 100 : 0,
      lowest: Math.min(...all),
      highest: Math.max(...all),
      since: ref.date,
      isDemo: h.some((p) => p.demo),
    };
  }

  function changePill(delta, pct) {
    if (delta == null || Math.round(delta) === 0) return `<span class="pill flat">No change</span>`;
    const down = delta < 0;
    return `<span class="pill ${down ? "down" : "up"}">${down ? "▼" : "▲"} ${inr(Math.abs(delta))} (${Math.abs(pct).toFixed(1)}%)</span>`;
  }

  function sparkline(history, w = 110, h = 34) {
    const pts = (history || []).map(bestOf).filter((v) => v != null);
    if (pts.length < 2) return "";
    const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
    const d = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * w).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`).join(" ");
    const color = pts[pts.length - 1] <= pts[0] ? "var(--down)" : "var(--up)";
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }

  /* ---------- Layout (header/footer) ---------- */
  function header(active) {
    const link = (href, label, key) => `<a href="${href}" class="${active === key ? "active" : ""}">${label}</a>`;
    return `
    <header class="site-header"><div class="wrap">
      <a class="logo" href="index.html"><span class="logo-mark">📱</span>Track My Phone</a>
      <nav class="nav">
        ${link("index.html", "Home", "home")}
        ${link("upcoming.html", "Upcoming & Leaks", "upcoming")}
        ${link("prices.html", "Price Tracker", "prices")}
      </nav>
      <button class="theme-btn" id="themeBtn" title="Toggle dark / light" aria-label="Toggle theme">🌓</button>
    </div></header>`;
  }

  function footer(site) {
    return `<footer class="site-footer"><div class="wrap">
      <p>© ${new Date().getFullYear()} ${esc(site?.name || "Track My Phone")} · Leaks and expected prices are rumours until officially announced. Prices are checked every few days and may differ from the store.</p>
    </div></footer>`;
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("tmp-theme"); } catch (_) {}
    if (saved) document.documentElement.dataset.theme = saved;
    const btn = document.getElementById("themeBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("tmp-theme", next); } catch (_) {}
    });
  }

  async function mount(active) {
    let site = {};
    try { site = await loadJSON("data/site.json"); } catch (_) {}
    document.body.insertAdjacentHTML("afterbegin", header(active));
    document.body.insertAdjacentHTML("beforeend", footer(site));
    initTheme();
    return site;
  }

  const statusLabel = { rumored: "Rumoured", teased: "Teased", confirmed: "Launch confirmed", launched: "Launched" };

  return { loadJSON, inr, fmtDate, esc, param, buyUrl, bestOf, priceSummary, changePill, sparkline, mount, statusLabel };
})();
