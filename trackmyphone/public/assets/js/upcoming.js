(async () => {
  await TMP.mount("upcoming");
  const list = await TMP.loadJSON("data/upcoming.json");
  const filters = [["all", "All"], ["rumored", "Rumoured"], ["teased", "Teased"], ["confirmed", "Confirmed"], ["launched", "Launched"]];
  let active = "all";
  const fEl = document.getElementById("filters");
  const lEl = document.getElementById("list");

  function render() {
    fEl.innerHTML = filters
      .map(([k, l]) => `<button class="chip ${k === active ? "active" : ""}" data-k="${k}">${l}</button>`)
      .join("");
    const items = list.filter((u) => active === "all" || u.status === active);
    lEl.innerHTML = items.length ? items.map(upcomingCard).join("") : `<div class="card empty">Nothing here yet.</div>`;
  }
  fEl.addEventListener("click", (e) => {
    const k = e.target.dataset.k;
    if (k) { active = k; render(); }
  });
  render();
})();

function upcomingCard(u) {
  return `<a class="card phone-card" href="upcoming-phone.html?id=${encodeURIComponent(u.id)}">
    <div class="thumb"><img src="${TMP.esc(u.image)}" alt="" loading="lazy"></div>
    <div class="body">
      <div class="row"><span class="brand">${TMP.esc(u.brand)}</span><span class="pill status-${u.status}">${TMP.statusLabel[u.status] || u.status}</span></div>
      <div class="name">${TMP.esc(u.name)}</div>
      <p class="muted small" style="margin:0">${TMP.esc(u.summary || "")}</p>
      <dl class="kv" style="margin-top:auto">
        <dt>Launch</dt><dd>${TMP.esc(u.expectedLaunch || "TBA")}</dd>
        <dt>India price</dt><dd>${u.expectedPrice ? "~" + TMP.inr(u.expectedPrice) + " (expected)" : "TBA"}</dd>
      </dl>
    </div>
  </a>`;
}
