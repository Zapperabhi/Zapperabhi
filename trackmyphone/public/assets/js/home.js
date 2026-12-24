(async () => {
  await TMP.mount("home");
  const [phones, history, upcoming, founders] = await Promise.all([
    TMP.loadJSON("data/phones.json"),
    TMP.loadJSON("data/price-history.json"),
    TMP.loadJSON("data/upcoming.json"),
    TMP.loadJSON("data/founders.json").catch(() => []),
  ]);
  const e = TMP.esc;
  TMP.assignSegments(phones, history);
  const liveSegs = TMP.SEGMENTS.filter((g) => phones.some((p) => p.segment === g.key));

  /* Hero: fan of phones that opens on load and spreads as you scroll */
  const fanPics = [phones[9], upcoming[3], phones[4], upcoming[1], phones[11]].filter(Boolean);
  const fan = document.getElementById("fan");
  const layout = [[-2, 46, -14], [-1, 16, -7], [0, 0, 0], [1, 16, 7], [2, 46, 14]];
  fan.innerHTML = fanPics.map((p, i) => {
    const [x, y, r] = layout[i];
    return `<div class="ph" style="--x:calc(${x} * var(--gap));--y:${y}px;--r:${r}deg;z-index:${3 - Math.abs(x)}"><img src="${e(p.image)}" alt=""></div>`;
  }).join("");
  const setGap = () => fan.style.setProperty("--gap", Math.min(150, fan.clientWidth / 5.6) + "px");
  setGap(); addEventListener("resize", setGap);
  fan.style.setProperty("--spread", "0.15");
  requestAnimationFrame(() => setTimeout(() => {
    fan.querySelectorAll(".ph").forEach((el) => (el.style.transition = "transform 1.1s cubic-bezier(.2,.8,.2,1)"));
    fan.style.setProperty("--spread", "1");
    setTimeout(() => fan.querySelectorAll(".ph").forEach((el) => (el.style.transition = "")), 1200);
  }, 120));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let ticking = false;
    addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const t = Math.min(1, scrollY / 500);
        fan.style.setProperty("--spread", (1 + t * 0.45).toFixed(3));
        fan.style.opacity = String(1 - t * 0.5);
        ticking = false;
      });
    }, { passive: true });
  }

  /* Founders */
  document.getElementById("founders").innerHTML = founders.map((f, i) => `
    <div class="card founder reveal" style="--d:${i * 0.1}s">
      <div class="avatar"><img src="${e(f.image)}" alt="${e(f.name)}" loading="lazy"></div>
      <div class="handle">${e(f.name)}</div>
      <div class="role">${e(f.role || "")}</div>
      <p>${e(f.bio || "").replace(/@(\w{1,15})/g, '<a href="https://x.com/$1" target="_blank" rel="noopener">@$1</a>')}</p>
      <a class="x-link" href="https://x.com/${encodeURIComponent(f.handle)}" target="_blank" rel="noopener">𝕏 Follow @${e(f.handle)}</a>
    </div>`).join("");

  /* Stats with count-up */
  const confirmed = upcoming.filter((u) => u.launchDate && u.launchDate.startsWith("2027-01")).length;
  const stats = [[upcoming.length, "upcoming phones tracked"], [confirmed, "launching in Jan 2027"], [phones.length, "phones in the price tracker"], [liveSegs.length, "budget segments"]];
  document.getElementById("stats").innerHTML = stats.map(([n, l], i) =>
    `<div class="reveal" style="--d:${i * 0.08}s"><div class="big grad-text" data-count="${n}">${n}</div><div class="lbl">${l}</div></div>`).join("");
  const counters = document.querySelectorAll("[data-count]");
  const run = (el) => {
    const end = +el.dataset.count, t0 = performance.now(); el.textContent = "0";
    const step = (t) => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const o = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { run(x.target); o.unobserve(x.target); } }), { threshold: 0.5 });
    counters.forEach((c) => o.observe(c));
  } else counters.forEach((c) => (c.textContent = c.dataset.count));

  /* Upcoming rail */
  const sorted = [...upcoming].sort((a, b) => (a.sortDate || "9").localeCompare(b.sortDate || "9"));
  document.getElementById("soon").innerHTML = sorted.map((u, i) => TMP.upcomingCard(u, i)).join("");

  /* Segments */
  document.getElementById("segs").innerHTML = liveSegs.map((seg, i) => {
    const list = phones.filter((p) => p.segment === seg.key);
    return `<div class="card seg-tile reveal" style="--d:${i * 0.1}s">
      <div><span class="muted small" style="font-weight:700">${seg.title.split(" ")[0].toUpperCase()}</span><div class="range">${seg.title.split(" ")[1]}</div><div class="muted small">${e(seg.blurb)}</div></div>
      <ul>${list.map((p) => {
        const s = TMP.priceSummary(history[p.id], p.launchPrice);
        return `<li><a href="price-phone.html?id=${encodeURIComponent(p.id)}"><img src="${e(p.image)}" alt="" loading="lazy"><span><span class="nm">${e(p.brand)} ${e(p.name)}</span><br><span class="muted small">${e(p.variant)}</span></span><span class="pr num">${s ? TMP.inr(s.current) : "—"}</span></a></li>`;
      }).join("")}</ul>
      <a href="prices.html#${seg.key}" style="font-weight:700">See ${seg.title.toLowerCase()} →</a>
    </div>`;
  }).join("");

  TMP.reveal();
})();
