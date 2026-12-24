/* Track My Phone — shared helpers used by every page. */
const TMP = (() => {
  const cache = {};
  const STORES = [
    { key: "amazon", label: "Amazon", color: "var(--amazon)" },
    { key: "flipkart", label: "Flipkart", color: "var(--flipkart)" },
    { key: "price", label: "Reported price", color: "var(--reported)" },
  ];
  const SEGMENTS = [
    { key: "under-30k", title: "Under ₹30,000", short: "₹30k", blurb: "Value-for-money phones that punch way above their price." },
    { key: "under-50k", title: "Under ₹50,000", short: "₹50k", blurb: "The sweet spot: flagship features without the flagship bill." },
    { key: "under-80k", title: "Under ₹80,000", short: "₹80k", blurb: "Premium phones and compact flagships worth the money." },
    { key: "above-80k", title: "Above ₹80,000", short: "₹80k+", blurb: "Flagships that cost more than ₹80,000 right now." },
  ];
  const LIMITS = { "under-30k": 30000, "under-50k": 50000, "under-80k": 80000, "above-80k": Infinity };
  // A phone's section follows its current price, so it moves by itself when the price changes.
  // Prices up to ₹500 over a limit (₹30,499) still count as that budget.
  function assignSegments(phones, history) {
    for (const p of phones) {
      const s = priceSummary((history || {})[p.id], p.launchPrice);
      const price = s ? s.current : p.launchPrice;
      p.segment = SEGMENTS.find((g) => price <= LIMITS[g.key] + 500).key;
    }
    return phones;
  }

  async function loadJSON(path) {
    if (!cache[path]) {
      cache[path] = fetch(path, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${path}`);
        return r.json();
      });
    }
    return cache[path];
  }

  const inr = (n) => (n == null || isNaN(n) ? "—" : "₹" + Math.round(n).toLocaleString("en-IN"));
  const toDate = (d) => new Date(String(d).length === 10 ? d + "T00:00:00" : d);
  const fmtDate = (d) => toDate(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const param = (k) => new URLSearchParams(location.search).get(k);

  /* Buy links: a store's productUrl if set, otherwise a store search.
     Affiliate IDs come from data/site.json → affiliate (empty for now). */
  function buyUrl(store, phone, site) {
    const s = (phone.stores || {})[store] || {};
    const q = encodeURIComponent(`${phone.brand} ${phone.name} ${phone.variant || ""}`.trim());
    let url = s.productUrl || (store === "amazon" ? `https://www.amazon.in/s?k=${q}` : `https://www.flipkart.com/search?q=${q}`);
    const aff = (site && site.affiliate) || {};
    try {
      const u = new URL(url);
      if (store === "amazon" && aff.amazonTag) u.searchParams.set("tag", aff.amazonTag);
      if (store === "flipkart" && aff.flipkartAffid) u.searchParams.set("affid", aff.flipkartAffid);
      url = u.toString();
    } catch (_) {}
    return url;
  }

  /* ---------- Price maths ----------
     history point: { date, amazon?, flipkart?, price?, note? }
     amazon/flipkart come from the price fetcher; price is a reported/reference price. */
  const bestOf = (p) => {
    const vals = STORES.map((s) => p[s.key]).filter((v) => typeof v === "number");
    return vals.length ? Math.min(...vals) : null;
  };

  function priceSummary(history, launchPrice) {
    const h = (history || []).filter((p) => bestOf(p) != null);
    if (!h.length) return null;
    const last = h[h.length - 1];
    const current = bestOf(last);
    const weekAgo = toDate(last.date); weekAgo.setDate(weekAgo.getDate() - 7);
    let ref = null;
    for (let i = h.length - 2; i >= 0; i--) if (toDate(h[i].date) <= weekAgo && toDate(h[i].date) >= new Date(weekAgo - 14 * 864e5)) { ref = h[i]; break; }
    const all = h.map(bestOf);
    const base = launchPrice || bestOf(h[0]);
    return {
      current, last, points: h.length,
      weekChange: ref ? current - bestOf(ref) : null,
      weekChangePct: ref ? ((current - bestOf(ref)) / bestOf(ref)) * 100 : null,
      launchChange: base ? current - base : null,
      launchChangePct: base ? ((current - base) / base) * 100 : null,
      lowest: Math.min(...all), highest: Math.max(...all),
    };
  }

  function changePill(delta, pct, suffix = "") {
    if (delta == null) return "";
    if (Math.round(delta) === 0) return `<span class="pill flat">No change${suffix}</span>`;
    const down = delta < 0;
    return `<span class="pill ${down ? "down" : "up"}" title="${down ? "Cheaper" : "Costlier"}${suffix}">${down ? "▼" : "▲"} ${inr(Math.abs(delta))} (${Math.abs(pct).toFixed(0)}%)${suffix}</span>`;
  }

  function sparkline(history, w = 96, h = 30) {
    const pts = (history || []).map(bestOf).filter((v) => v != null);
    if (pts.length < 2) return "";
    const min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
    const d = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * w).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`).join(" ");
    const color = pts[pts.length - 1] <= pts[0] ? "var(--down)" : "var(--up)";
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }

  /* ---------- Layout ---------- */
  function header(active) {
    const link = (href, label, key) => `<a href="${href}" class="${active === key ? "active" : ""}">${label}</a>`;
    return `
    <header class="site-header"><div class="wrap">
      <a class="logo" href="index.html" aria-label="Track My Phone home"><img src="images/logo-mark.svg" alt="" width="32" height="32"><span>Track My <b>Phone</b></span></a>
      <nav class="nav" aria-label="Main">
        ${link("index.html", "Home", "home")}
        ${link("upcoming.html", "Upcoming &amp; Leaks", "upcoming")}
        ${link("prices.html", "Price Tracker", "prices")}
      </nav>
      <button class="theme-btn" id="themeBtn" title="Dark / light mode" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button>
    </div></header>`;
  }

  function footer(site) {
    return `<footer class="site-footer"><div class="wrap">
      <a class="logo" href="index.html"><img src="images/logo-mark.svg" alt="" width="26" height="26"><span>Track My <b>Phone</b></span></a>
      <span>Leaks and expected prices are rumours until officially announced. Prices can change at any time on the store. © ${new Date().getFullYear()} ${esc(site?.name || "Track My Phone")}</span>
    </div></footer>`;
  }

  function initTheme() {
    const btn = document.getElementById("themeBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("tmp-theme", next); } catch (_) {}
    });
  }

  /* Fade-up on scroll. Call after content is in the page. */
  let io;
  function reveal(root = document) {
    const els = root.querySelectorAll(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    io ||= new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach((e) => io.observe(e));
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

  function dateBadge(u) {
    if (!u.launchDate) return `<span class="date-badge tba"><span class="d">TBA</span><span class="m">${esc((u.expectedLaunch || "").split(" ").slice(0, 1).join(" ") || "Soon")}</span></span>`;
    const d = toDate(u.launchDate);
    return `<span class="date-badge"><span class="d">${d.getDate()}</span><span class="m">${d.toLocaleDateString("en-IN", { month: "short" })} ${String(d.getFullYear()).slice(2)}</span></span>`;
  }

  function upcomingCard(u, i = 0) {
    const specs = Object.entries(u.specs || {}).filter(([k]) => !/note|price/i.test(k)).slice(0, 3);
    return `<a class="card up-card reveal" style="--d:${(i % 4) * 0.07}s" href="upcoming-phone.html?id=${encodeURIComponent(u.id)}">
      <div class="img-tile">${dateBadge(u)}<img src="${esc(u.image)}" alt="${esc(u.name)}" loading="lazy"></div>
      <div class="body">
        <div class="row"><span class="brand">${esc(u.brand)}</span><span class="pill status-${u.status}">${statusLabel[u.status] || u.status}</span></div>
        <div class="name">${esc(u.name)}</div>
        <ul class="mini-specs">${specs.map(([, v]) => `<li>${esc(v.replace(/\s*\((leak|China.*?)\)/i, ""))}</li>`).join("")}</ul>
        <div class="row" style="margin-top:auto;padding-top:8px"><span class="muted small">Expected price</span><span class="price">${u.expectedPrice ? "~" + inr(u.expectedPrice) : "TBA"}</span></div>
      </div>
    </a>`;
  }

  function priceCard(p, history, i = 0) {
    const s = priceSummary(history, p.launchPrice);
    return `<a class="card p-card reveal" style="--d:${(i % 4) * 0.07}s" href="price-phone.html?id=${encodeURIComponent(p.id)}">
      <div class="img-tile"><img src="${esc(p.image)}" alt="${esc(p.brand + " " + p.name)}" loading="lazy"></div>
      <div class="body">
        <span class="brand">${esc(p.brand)}</span>
        <div class="name">${esc(p.name)}</div>
        <p class="tagline">${esc(p.tagline || "")}</p>
        <div class="row"><span class="price num">${s ? inr(s.current) : "—"}</span>${sparkline(history)}</div>
        <div class="foot"><span class="muted small">${esc(p.variant || "")}</span>${s && s.points > 1 ? changePill(s.launchChange, s.launchChangePct, " vs launch") : '<span class="pill flat">Launch price</span>'}</div>
      </div>
    </a>`;
  }

  return { STORES, SEGMENTS, assignSegments, loadJSON, inr, toDate, fmtDate, esc, param, buyUrl, bestOf, priceSummary, changePill, sparkline, mount, reveal, statusLabel, upcomingCard, priceCard };
})();
