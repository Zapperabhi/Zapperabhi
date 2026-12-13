(async () => {
  await TMP.mount("prices");
  const [phones, hist] = await Promise.all([
    TMP.loadJSON("data/phones.json"),
    TMP.loadJSON("data/price-history.json"),
  ]);
  const rows = phones.map((p) => ({ p, s: TMP.priceSummary(hist[p.id]), h: hist[p.id] || [] }));
  if (rows.some((r) => r.s && r.s.isDemo)) {
    document.getElementById("notice").innerHTML =
      `<div class="notice">Some prices below are <b>demo data</b> (marked “Demo”). They are replaced automatically once real price checks run.</div>`;
  }
  const qBrand = TMP.param("brand");
  const brands = ["All", ...[...new Set(phones.map((p) => p.brand))].sort()];
  let brand = brands.includes(qBrand) ? qBrand : "All";
  let sort = "drop";
  const bEl = document.getElementById("brands");
  const lEl = document.getElementById("list");
  const sEl = document.getElementById("sort");

  function render() {
    bEl.innerHTML = brands.map((b) => `<button class="chip ${b === brand ? "active" : ""}" data-b="${TMP.esc(b)}">${TMP.esc(b)}</button>`).join("");
    let items = rows.filter((r) => brand === "All" || r.p.brand === brand);
    const val = (r) => (r.s ? r.s.current : Infinity);
    if (sort === "drop") items.sort((a, b) => (a.s?.weekChangePct ?? 0) - (b.s?.weekChangePct ?? 0));
    if (sort === "low") items.sort((a, b) => val(a) - val(b));
    if (sort === "high") items.sort((a, b) => val(b) - val(a));
    lEl.innerHTML = items.length ? items.map(row).join("") : `<div class="card empty">No phones for this brand yet.</div>`;
  }
  function row({ p, s, h }) {
    return `<a class="card price-row" href="price-phone.html?id=${encodeURIComponent(p.id)}">
      <img src="${TMP.esc(p.image)}" alt="" loading="lazy">
      <div class="meta">
        <div class="muted small">${TMP.esc(p.brand)}${s && s.isDemo ? ' · <span class="pill flat">Demo</span>' : ""}</div>
        <div class="name">${TMP.esc(p.name)}</div>
        <div class="muted small">${TMP.esc(p.variant || "")} · Launch ${TMP.inr(p.launchPrice)}</div>
      </div>
      <div class="right">
        <span class="spark-wrap">${TMP.sparkline(h)}</span>
        <span class="price num">${s ? TMP.inr(s.current) : "—"}</span>
        ${s ? TMP.changePill(s.weekChange, s.weekChangePct) : '<span class="pill flat">No data</span>'}
      </div>
    </a>`;
  }
  bEl.addEventListener("click", (e) => {
    const b = e.target.dataset.b;
    if (!b) return;
    brand = b;
    const u = new URL(location.href);
    b === "All" ? u.searchParams.delete("brand") : u.searchParams.set("brand", b);
    history.replaceState(null, "", u);
    render();
  });
  sEl.addEventListener("change", () => { sort = sEl.value; render(); });
  render();
})();
