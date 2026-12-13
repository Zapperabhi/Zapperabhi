(async () => {
  const site = await TMP.mount("prices");
  const [phones, allHistory] = await Promise.all([
    TMP.loadJSON("data/phones.json"),
    TMP.loadJSON("data/price-history.json"),
  ]);
  const p = phones.find((x) => x.id === TMP.param("id"));
  const el = document.getElementById("detail");
  if (!p) { el.innerHTML = `<div class="card empty">Phone not found. <a href="prices.html">Back to price tracker</a></div>`; return; }
  document.title = `${p.brand} ${p.name} price history · Track My Phone`;
  const e = TMP.esc;
  const h = allHistory[p.id] || [];
  const s = TMP.priceSummary(h);
  const last = s ? s.last : {};

  const store = (key, label, color) => `
    <div class="store-row">
      <div class="store-name"><span class="dot" style="background:${color}"></span>${label}</div>
      <div class="num" style="font-weight:800;font-size:1.15rem">${TMP.inr(last[key])}</div>
      <a class="btn btn-${key}" href="${e(TMP.buyUrl(key, p, site))}" target="_blank" rel="noopener nofollow sponsored">Buy on ${label} ↗</a>
    </div>`;

  el.innerHTML = `
    <p class="small"><a href="prices.html">← Price tracker</a> · <a href="prices.html?brand=${encodeURIComponent(p.brand)}">More ${e(p.brand)} phones</a></p>
    ${s && s.isDemo ? `<div class="notice">This graph uses <b>demo data</b>. Real prices replace it after the first price check.</div>` : ""}
    <div class="detail-head">
      <div class="img-box"><img src="${e(p.image)}" alt="${e(p.name)}"></div>
      <div>
        <div class="muted" style="font-weight:700">${e(p.brand)}</div>
        <h1>${e(p.name)}</h1>
        <p class="muted">${e(p.variant || "")}</p>
        <p><span class="num" style="font-size:2rem;font-weight:800">${s ? TMP.inr(s.current) : "—"}</span>
           &nbsp;${s ? TMP.changePill(s.weekChange, s.weekChangePct) + ' <span class="muted small">vs ' + TMP.fmtDate(s.since) + "</span>" : ""}</p>
        <div class="chips">${(p.highlights || []).map((x) => `<span class="pill flat">${e(x)}</span>`).join("")}</div>
      </div>
    </div>
    <div class="stats section" style="margin-bottom:16px">
      <div class="card stat"><div class="label">Launch price</div><div class="value num">${TMP.inr(p.launchPrice)}</div></div>
      <div class="card stat"><div class="label">Lowest tracked</div><div class="value num" style="color:var(--down)">${s ? TMP.inr(s.lowest) : "—"}</div></div>
      <div class="card stat"><div class="label">Highest tracked</div><div class="value num" style="color:var(--up)">${s ? TMP.inr(s.highest) : "—"}</div></div>
      <div class="card stat"><div class="label">Below launch price</div><div class="value num">${s && p.launchPrice ? TMP.inr(p.launchPrice - s.current) : "—"}</div></div>
    </div>
    <div class="card pad">
      <div class="section-head" style="margin-bottom:8px">
        <h2 style="margin:0">Price history</h2>
        <div class="chips" id="range">
          <button class="chip" data-d="30">1M</button><button class="chip" data-d="90">3M</button><button class="chip active" data-d="0">All</button>
        </div>
      </div>
      <div class="legend" style="margin-bottom:8px">
        <span><span class="dot" style="background:var(--amazon)"></span> Amazon</span>
        <span><span class="dot" style="background:var(--flipkart)"></span> Flipkart</span>
      </div>
      <div class="chart-box" id="chart"></div>
    </div>
    <div class="card pad section">
      <h2>Where to buy</h2>
      ${store("amazon", "Amazon", "var(--amazon)")}
      ${store("flipkart", "Flipkart", "var(--flipkart)")}
      <p class="muted small" style="margin:12px 0 0">Last checked: ${last.date ? TMP.fmtDate(last.date) : "—"}. Prices on the store can change at any time.</p>
    </div>`;

  const chartEl = document.getElementById("chart");
  let days = 0;
  const draw = () => drawChart(chartEl, h, days);
  draw();
  document.getElementById("range").addEventListener("click", (ev) => {
    const d = ev.target.dataset.d;
    if (d == null) return;
    days = +d;
    [...ev.currentTarget.children].forEach((c) => c.classList.toggle("active", c === ev.target));
    draw();
  });
  addEventListener("resize", draw);
})();

function drawChart(box, history, days) {
  let pts = history.filter((p) => TMP.bestOf(p) != null);
  if (days && pts.length) {
    const cut = new Date(pts[pts.length - 1].date); cut.setDate(cut.getDate() - days);
    pts = pts.filter((p) => new Date(p.date) >= cut);
  }
  if (pts.length < 2) { box.innerHTML = `<div class="empty">Not enough data for a graph yet.</div>`; return; }

  const W = Math.max(320, box.clientWidth || 800), H = W < 500 ? 240 : 300;
  const m = { l: 56, r: 12, t: 12, b: 28 };
  const series = [["amazon", "var(--amazon)"], ["flipkart", "var(--flipkart)"]];
  const vals = pts.flatMap((p) => series.map(([k]) => p[k]).filter((v) => typeof v === "number"));
  let min = Math.min(...vals), max = Math.max(...vals);
  const pad = (max - min) * 0.15 || max * 0.05; min -= pad; max += pad;
  const t0 = +new Date(pts[0].date), t1 = +new Date(pts[pts.length - 1].date);
  const x = (d) => m.l + ((+new Date(d) - t0) / (t1 - t0 || 1)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - (v - min) / (max - min)) * (H - m.t - m.b);

  let g = "";
  for (let i = 0; i <= 4; i++) {
    const v = min + ((max - min) * i) / 4, yy = y(v);
    g += `<line class="grid-line" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/><text class="axis-label" x="${m.l - 8}" y="${yy + 4}" text-anchor="end">${TMP.inr(v)}</text>`;
  }
  const ticks = Math.min(5, pts.length);
  for (let i = 0; i < ticks; i++) {
    const p = pts[Math.round((i * (pts.length - 1)) / (ticks - 1 || 1))];
    const d = new Date(p.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    g += `<text class="axis-label" x="${x(p.date)}" y="${H - 8}" text-anchor="middle">${d}</text>`;
  }
  const lines = series.map(([k, c]) => {
    const d = pts.filter((p) => typeof p[k] === "number").map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
    return d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : "";
  }).join("");

  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history graph">${g}${lines}
    <line id="cx" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" stroke="var(--muted)" stroke-dasharray="3 3" style="display:none"/>
    <g id="dots"></g></svg><div class="chart-tip" id="tip"></div>`;

  const svg = box.querySelector("svg"), tip = box.querySelector("#tip"), cx = box.querySelector("#cx"), dots = box.querySelector("#dots");
  svg.addEventListener("pointermove", (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W;
    let best = pts[0];
    for (const p of pts) if (Math.abs(x(p.date) - px) < Math.abs(x(best.date) - px)) best = p;
    const bx = x(best.date);
    cx.setAttribute("x1", bx); cx.setAttribute("x2", bx); cx.style.display = "";
    dots.innerHTML = series.filter(([k]) => typeof best[k] === "number")
      .map(([k, c]) => `<circle cx="${bx}" cy="${y(best[k])}" r="4.5" fill="${c}" stroke="var(--surface)" stroke-width="2"/>`).join("");
    const topY = Math.min(...series.filter(([k]) => typeof best[k] === "number").map(([k]) => y(best[k])));
    tip.style.display = "block";
    tip.style.left = (bx / W) * r.width + "px";
    tip.style.top = (topY / H) * r.height + "px";
    tip.innerHTML = `<b>${TMP.fmtDate(best.date)}</b><br>Amazon: ${TMP.inr(best.amazon)}<br>Flipkart: ${TMP.inr(best.flipkart)}`;
  });
  svg.addEventListener("pointerleave", () => { tip.style.display = "none"; cx.style.display = "none"; dots.innerHTML = ""; });
}
