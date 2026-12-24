(async () => {
  await TMP.mount("upcoming");
  const list = (await TMP.loadJSON("data/upcoming.json")).sort((a, b) => (a.sortDate || "9").localeCompare(b.sortDate || "9"));
  const filters = [["all", "All"], ["confirmed", "Launch confirmed"], ["teased", "Teased"], ["rumored", "Rumoured"]];
  let active = "all";
  const fEl = document.getElementById("filters"), lEl = document.getElementById("list");
  function render() {
    fEl.innerHTML = filters.map(([k, l]) => `<button class="chip ${k === active ? "active" : ""}" data-k="${k}">${l}</button>`).join("");
    const items = list.filter((u) => active === "all" || u.status === active);
    lEl.innerHTML = items.length ? items.map((u, i) => TMP.upcomingCard(u, i)).join("") : `<div class="card empty">Nothing here yet.</div>`;
    TMP.reveal(lEl);
  }
  fEl.addEventListener("click", (ev) => { const k = ev.target.dataset.k; if (k) { active = k; render(); } });
  render(); TMP.reveal();
})();
