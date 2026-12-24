(async () => {
  const site = await TMP.mount("prices");
  const [phones, allHistory] = await Promise.all([TMP.loadJSON("data/phones.json"), TMP.loadJSON("data/price-history.json")]);
  const p = phones.find((x) => x.id === TMP.param("id"));
  const el = document.getElementById("detail");
  if (!p) { el.innerHTML = `<div class="card empty" style="margin-top:40px">Phone not found. <a href="prices.html">Back to price tracker</a></div>`; return; }
  document.title = `${p.brand} ${p.name} price in India & price history · Track My Phone`;
  const e = TMP.esc;
  const h = allHistory[p.id] || [];
  const s = TMP.priceSummary(h, p.launchPrice);
  TMP.assignSegments([p], allHistory);
  const last = s ? s.last : {};
  const seg = TMP.SEGMENTS.find((x) => x.key === p.segment);
  const specs = Object.entries(p.specs || {}).map(([k, v]) => `<tr><th>${e(k)}</th><td>${e(v)}</td></tr>`).join("");
  const storeRow = (key, label, color) => `
    <div class="store-row">
      <div class="store-name"><span class="dot" style="background:${color}"></span>${label}</div>
      <div class="num" style="font-weight:800">${typeof last[key] === "number" ? TMP.inr(last[key]) : '<span class="muted small" style="font-weight:600">Check on store</span>'}</div>
      <a class="btn btn-${key}" href="${e(TMP.buyUrl(key, p, site))}" target="_blank" rel="noopener nofollow sponsored">Buy on ${label} ↗</a>
    </div>`;

  el.innerHTML = `
    <p class="crumbs"><a href="prices.html">← Price tracker</a>${seg ? ` · <a href="prices.html#${seg.key}">${seg.title}</a>` : ""} · <a href="prices.html?brand=${encodeURIComponent(p.brand)}">More ${e(p.brand)}</a></p>
    <div class="detail-head">
      <div class="img-tile reveal"><img src="${e(p.image)}" alt="${e(p.brand + " " + p.name)}"></div>
      <div class="reveal" style="--d:.1s">
        <span class="eyebrow">${e(p.brand)}</span>
        <h1>${e(p.name)}</h1>
        <p class="muted" style="margin-bottom:6px">${e(p.variant || "")} · ${e(p.tagline || "")}</p>
        <div class="big-price num">${s ? TMP.inr(s.current) : "—"}</div>
        <p style="margin:6px 0 18px">${s && s.points > 1 ? TMP.changePill(s.launchChange, s.launchChangePct, " vs launch") : '<span class="pill flat">Launch price</span>'}
          ${s && s.weekChange != null ? " " + TMP.changePill(s.weekChange, s.weekChangePct, " this week") : ""}
          <span class="muted small"> · as of ${last.date ? TMP.fmtDate(last.date) : "—"}</span></p>
        <div class="btn-row">
          <a class="btn btn-amazon" href="${e(TMP.buyUrl("amazon", p, site))}" target="_blank" rel="noopener nofollow sponsored">Buy on Amazon</a>
          <a class="btn btn-flipkart" href="${e(TMP.buyUrl("flipkart", p, site))}" target="_blank" rel="noopener nofollow sponsored">Buy on Flipkart</a>
        </div>
      </div>
    </div>
    <div class="stats reveal" style="margin:30px 0 18px">
      <div class="card stat"><div class="label">Launch price</div><div class="value num">${TMP.inr(p.launchPrice)}</div><div class="muted small">${p.launchDate ? TMP.fmtDate(p.launchDate) : ""}</div></div>
      <div class="card stat"><div class="label">Lowest recorded</div><div class="value num" style="color:var(--down)">${s ? TMP.inr(s.lowest) : "—"}</div></div>
      <div class="card stat"><div class="label">Highest recorded</div><div class="value num" style="color:var(--up)">${s ? TMP.inr(s.highest) : "—"}</div></div>
      <div class="card stat"><div class="label">Change since launch</div><div class="value num">${s && s.launchChange != null ? (s.launchChange > 0 ? "+" : s.launchChange < 0 ? "−" : "") + TMP.inr(Math.abs(s.launchChange)) : "—"}</div></div>
    </div>
    <div class="card pad reveal">
      <div class="section-head" style="margin-bottom:10px">
        <h2 style="font-size:1.6rem;margin:0">Price history</h2>
        <div class="chips" id="range"><button class="chip" data-d="30">1M</button><button class="chip" data-d="90">3M</button><button class="chip active" data-d="0">All</button></div>
      </div>
      <div class="legend" id="legend" style="margin-bottom:10px"></div>
      <div class="chart-box" id="chart"></div>
      <p class="muted small" style="margin:12px 0 0">Points marked “reported” are launch and retail prices from news reports. Amazon and Flipkart lines appear once the automatic price check runs every 2 days.</p>
    </div>
    <div class="grid grid-2" style="margin:18px 0 30px">
      <div class="card pad reveal"><h2 style="font-size:1.6rem">Key specifications</h2><table class="specs">${specs}</table></div>
      <div class="card pad reveal" style="--d:.1s"><h2 style="font-size:1.6rem">Where to buy</h2>
        ${storeRow("amazon", "Amazon", "var(--amazon)")}${storeRow("flipkart", "Flipkart", "var(--flipkart)")}
        ${(p.sources || []).length ? `<h3 style="margin-top:22px">Sources</h3><div class="sources">${p.sources.map((u) => `<a href="${e(u)}" target="_blank" rel="noopener nofollow">${e(new URL(u).hostname.replace("www.", ""))} ↗</a>`).join("")}</div>` : ""}
      </div>
    </div>`;

  const used = TMP.STORES.filter((st) => h.some((pt) => typeof pt[st.key] === "number"));
  document.getElementById("legend").innerHTML = used.map((st) => `<span><span class="dot" style="background:${st.color}"></span>${st.label}</span>`).join("");
  const chartEl = document.getElementById("chart");
  let days = 0;
  const draw = (animate) => drawChart(chartEl, h, days, used, animate);
  draw(true);
  document.getElementById("range").addEventListener("click", (ev) => {
    const d = ev.target.dataset.d; if (d == null) return;
    days = +d; [...ev.currentTarget.children].forEach((c) => c.classList.toggle("active", c === ev.target)); draw(true);
  });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => draw(false), 150); });
  TMP.reveal();
})();

function drawChart(box, history, days, series, animate) {
  let pts = history.filter((p) => TMP.bestOf(p) != null);
  if (days && pts.length) { const cut = TMP.toDate(pts[pts.length - 1].date); cut.setDate(cut.getDate() - days); const f = pts.filter((p) => TMP.toDate(p.date) >= cut); if (f.length) pts = f; }
  if (!pts.length) { box.innerHTML = `<div class="empty">No prices recorded yet.</div>`; return; }
  const W = Math.max(320, box.clientWidth || 800), H = W < 520 ? 240 : 300, m = { l: 60, r: 18, t: 18, b: 30 };
  const vals = pts.flatMap((p) => series.map((s) => p[s.key]).filter((v) => typeof v === "number"));
  let min = Math.min(...vals), max = Math.max(...vals);
  const pad = (max - min) * 0.25 || max * 0.08; min -= pad; max += pad;
  const t0 = +TMP.toDate(pts[0].date), t1 = +TMP.toDate(pts[pts.length - 1].date);
  const single = t1 === t0;
  const x = (d) => single ? (m.l + W - m.r) / 2 : m.l + ((+TMP.toDate(d) - t0) / (t1 - t0)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - (v - min) / (max - min)) * (H - m.t - m.b);
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = min + ((max - min) * i) / 4, yy = y(v); g += `<line class="grid-line" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${m.l - 8}" y="${yy + 4}" text-anchor="end">${TMP.inr(v)}</text>`; }
  const ticks = single ? [pts[0]] : [...new Map([0, 0.25, 0.5, 0.75, 1].map((k) => { const t = t0 + k * (t1 - t0); return [k, { date: new Date(t).toISOString().slice(0, 10) }]; })).values()];
  for (const p of ticks) g += `<text class="axis-label" x="${x(p.date)}" y="${H - 8}" text-anchor="middle">${TMP.toDate(p.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}</text>`;
  let lines = "", dots = "";
  for (const s of series) {
    const sp = pts.filter((p) => typeof p[s.key] === "number");
    if (sp.length > 1) {
      const d = sp.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p[s.key]).toFixed(1)}`).join(" ");
      lines += `<path class="${animate ? "draw" : ""}" d="${d}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    dots += sp.map((p) => `<circle cx="${x(p.date)}" cy="${y(p[s.key])}" r="5" fill="${s.color}" stroke="var(--surface)" stroke-width="2.5"/>`).join("");
  }
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history graph">${g}${lines}${dots}
    <line id="cx" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" stroke="var(--muted)" stroke-dasharray="3 3" style="display:none"/><g id="hl"></g></svg><div class="chart-tip" id="tip"></div>`;
  box.querySelectorAll("path.draw").forEach((p) => p.style.setProperty("--len", Math.ceil(p.getTotalLength())));
  const svg = box.querySelector("svg"), tip = box.querySelector("#tip"), cx = box.querySelector("#cx"), hl = box.querySelector("#hl");
  svg.addEventListener("pointermove", (ev) => {
    const r = svg.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * W;
    let best = pts[0]; for (const p of pts) if (Math.abs(x(p.date) - px) < Math.abs(x(best.date) - px)) best = p;
    const bx = x(best.date), ss = series.filter((s) => typeof best[s.key] === "number");
    cx.setAttribute("x1", bx); cx.setAttribute("x2", bx); cx.style.display = "";
    hl.innerHTML = ss.map((s) => `<circle cx="${bx}" cy="${y(best[s.key])}" r="7" fill="${s.color}" stroke="var(--surface)" stroke-width="3"/>`).join("");
    tip.style.display = "block"; tip.style.left = (bx / W) * r.width + "px"; tip.style.top = (Math.min(...ss.map((s) => y(best[s.key]))) / H) * r.height + "px";
    tip.innerHTML = `<b>${TMP.fmtDate(best.date)}</b><br>${ss.map((s) => `${s.label}: ${TMP.inr(best[s.key])}`).join("<br>")}${best.note ? `<br><span style="opacity:.75">${TMP.esc(best.note)}</span>` : ""}`;
  });
  svg.addEventListener("pointerleave", () => { tip.style.display = "none"; cx.style.display = "none"; hl.innerHTML = ""; });
}
