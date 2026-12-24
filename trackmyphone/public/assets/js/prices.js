(async () => {
  await TMP.mount("prices");
  const [phones, hist] = await Promise.all([TMP.loadJSON("data/phones.json"), TMP.loadJSON("data/price-history.json")]);
  TMP.assignSegments(phones, hist);
  const brands = ["All", ...[...new Set(phones.map((p) => p.brand))].sort((a, b) => a.localeCompare(b))];
  const q = TMP.param("brand");
  let brand = brands.includes(q) ? q : "All";
  const bEl = document.getElementById("brands"), sEl = document.getElementById("segments");
  function render() {
    bEl.innerHTML = brands.map((b) => `<button class="chip ${b === brand ? "active" : ""}" data-b="${TMP.esc(b)}">${TMP.esc(b)}</button>`).join("");
    const html = TMP.SEGMENTS.map((seg) => {
      const items = phones.filter((p) => p.segment === seg.key && (brand === "All" || p.brand === brand));
      if (!items.length) return "";
      return `<section class="segment" id="${seg.key}">
        <div class="segment-head reveal"><h2>${seg.title}</h2><span class="tag">${TMP.esc(seg.blurb)}</span></div>
        <div class="grid grid-4">${items.map((p, i) => TMP.priceCard(p, hist[p.id], i)).join("")}</div>
      </section>`;
    }).join("");
    sEl.innerHTML = html || `<div class="card empty" style="margin-top:30px">No phones from ${TMP.esc(brand)} yet.</div>`;
    TMP.reveal(sEl);
  }
  bEl.addEventListener("click", (ev) => {
    const b = ev.target.dataset.b; if (!b) return;
    brand = b;
    const u = new URL(location.href);
    b === "All" ? u.searchParams.delete("brand") : u.searchParams.set("brand", b);
    history.replaceState(null, "", u);
    render();
  });
  render(); TMP.reveal();
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
})();
