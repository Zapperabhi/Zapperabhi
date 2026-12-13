(async () => {
  const site = await TMP.mount("home");
  const [phones, history, upcoming] = await Promise.all([
    TMP.loadJSON("data/phones.json"),
    TMP.loadJSON("data/price-history.json"),
    TMP.loadJSON("data/upcoming.json"),
  ]);

  const rows = phones
    .map((p) => ({ p, s: TMP.priceSummary(history[p.id]) }))
    .filter((r) => r.s)
    .sort((a, b) => Math.abs(b.s.weekChangePct) - Math.abs(a.s.weekChangePct))
    .slice(0, 4);
  document.getElementById("movers").innerHTML = rows.length
    ? rows.map(({ p, s }) => priceRow(p, s, history[p.id])).join("")
    : `<div class="card empty">No price data yet.</div>`;

  const soon = upcoming.filter((u) => u.status !== "launched").slice(0, 3);
  document.getElementById("soon").innerHTML = soon.map(upcomingCard).join("");
})();

function priceRow(p, s, h) {
  return `<a class="card price-row" href="price-phone.html?id=${encodeURIComponent(p.id)}">
    <img src="${TMP.esc(p.image)}" alt="" loading="lazy">
    <div class="meta"><div class="muted small">${TMP.esc(p.brand)}</div><div class="name">${TMP.esc(p.name)}</div><div class="muted small">${TMP.esc(p.variant || "")}</div></div>
    <div class="right"><span class="spark-wrap">${TMP.sparkline(h)}</span><span class="price num">${TMP.inr(s.current)}</span>${TMP.changePill(s.weekChange, s.weekChangePct)}</div>
  </a>`;
}

function upcomingCard(u) {
  return `<a class="card phone-card" href="upcoming-phone.html?id=${encodeURIComponent(u.id)}">
    <div class="thumb"><img src="${TMP.esc(u.image)}" alt="" loading="lazy"></div>
    <div class="body">
      <div class="row"><span class="brand">${TMP.esc(u.brand)}</span><span class="pill status-${u.status}">${TMP.statusLabel[u.status] || u.status}</span></div>
      <div class="name">${TMP.esc(u.name)}</div>
      <dl class="kv">
        <dt>Launch</dt><dd>${TMP.esc(u.expectedLaunch || "TBA")}</dd>
        <dt>India price</dt><dd>${u.expectedPrice ? "~" + TMP.inr(u.expectedPrice) + " (expected)" : "TBA"}</dd>
      </dl>
      <div class="muted small">${(u.updates || []).length} update(s) · ${(u.media || []).length} media</div>
    </div>
  </a>`;
}
