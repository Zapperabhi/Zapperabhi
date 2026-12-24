(async () => {
  await TMP.mount("upcoming");
  const list = await TMP.loadJSON("data/upcoming.json");
  const u = list.find((x) => x.id === TMP.param("id"));
  const el = document.getElementById("detail");
  if (!u) { el.innerHTML = `<div class="card empty" style="margin-top:40px">Phone not found. <a href="upcoming.html">Back to upcoming phones</a></div>`; return; }
  document.title = `${u.name}: India launch date, specs & expected price · Track My Phone`;
  const e = TMP.esc;
  const specs = Object.entries(u.specs || {}).map(([k, v]) => `<tr><th>${e(k)}</th><td>${e(v)}</td></tr>`).join("");
  const updates = (u.updates || []).map((n) => `<li>
      <div class="when">${(n.type || "news").toUpperCase()} · ADDED ${TMP.fmtDate(n.date).toUpperCase()}</div>
      <div class="ttl">${e(n.title)}</div>
      ${n.text ? `<div class="muted">${e(n.text)}</div>` : ""}
      ${n.source ? `<a class="small" href="${e(n.source)}" target="_blank" rel="noopener nofollow">Read source ↗</a>` : ""}
    </li>`).join("");

  el.innerHTML = `
    <p class="crumbs"><a href="upcoming.html">← Upcoming phones</a></p>
    <div class="detail-head">
      <div class="img-tile reveal"><img src="${e(u.image)}" alt="${e(u.name)}"></div>
      <div class="reveal" style="--d:.1s">
        <span class="eyebrow">${e(u.brand)}</span>
        <h1>${e(u.name)}</h1>
        <p><span class="pill status-${u.status}">${TMP.statusLabel[u.status] || u.status}</span></p>
        <p class="lead" style="font-size:1.1rem">${e(u.summary || "")}</p>
        <div class="stats">
          <div class="card stat"><div class="label">India launch</div><div class="value" style="font-size:1.05rem">${e(u.indiaLaunch || u.expectedLaunch || "TBA")}</div></div>
          <div class="card stat"><div class="label">Expected India price</div><div class="value">${u.expectedPrice ? "~" + TMP.inr(u.expectedPrice) : "TBA"}</div><div class="muted small">${e(u.priceRange || "")}</div></div>
        </div>
      </div>
    </div>
    <div class="grid grid-2" style="margin-top:36px">
      <div class="card pad reveal"><h2 style="font-size:1.6rem">Specifications</h2><table class="specs">${specs || "<tr><td>TBA</td></tr>"}</table>
        <p class="muted small" style="margin:14px 0 0">“Leak” means not confirmed by the brand yet.</p></div>
      <div class="card pad reveal" style="--d:.1s"><h2 style="font-size:1.6rem">Leaks &amp; news</h2>${updates ? `<ul class="timeline">${updates}</ul>` : `<p class="muted">No updates yet.</p>`}</div>
    </div>
    <section style="margin:40px 0 20px" class="reveal">
      <h2 style="font-size:1.6rem">Images, videos &amp; posts</h2>
      <div class="media-grid" id="media"></div>
    </section>`;
  renderMedia(u.media || []);
  TMP.reveal();
})();

/* media items in data/upcoming.json:
   { "type": "youtube", "url": "https://www.youtube.com/watch?v=XXXX" }
   { "type": "tweet",   "url": "https://x.com/user/status/123" }
   { "type": "image",   "src": "images/media/file.jpg", "caption": "Leaked render" }
   { "type": "link",    "url": "https://...", "caption": "Article" }  */
function renderMedia(items) {
  const box = document.getElementById("media"), e = TMP.esc;
  if (!items.length) { box.innerHTML = `<p class="muted">No media yet. Add YouTube videos, X posts or images with <code>npm run add-media</code>.</p>`; return; }
  let hasTweet = false;
  box.innerHTML = items.map((m) => {
    if (m.type === "youtube") { const id = ytId(m.url); return id ? `<div><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${e(id)}" title="${e(m.caption || "Video")}" loading="lazy" allowfullscreen></iframe></div>${m.caption ? `<div class="muted small" style="padding-top:6px">${e(m.caption)}</div>` : ""}</div>` : ""; }
    if (m.type === "tweet") { hasTweet = true; return `<div class="card pad"><blockquote class="twitter-tweet" data-dnt="true"><a href="${e(String(m.url).replace("://x.com/", "://twitter.com/"))}">View post on X</a></blockquote></div>`; }
    if (m.type === "image") return `<figure class="media-img"><img src="${e(m.src)}" alt="${e(m.caption || "")}" loading="lazy">${m.caption ? `<figcaption>${e(m.caption)}</figcaption>` : ""}</figure>`;
    if (m.type === "link") return `<a class="card pad" href="${e(m.url)}" target="_blank" rel="noopener nofollow">${e(m.caption || m.url)} ↗</a>`;
    return "";
  }).join("");
  if (hasTweet) { const s = document.createElement("script"); s.src = "https://platform.twitter.com/widgets.js"; s.async = true; document.body.appendChild(s); }
}
function ytId(url) {
  try { const u = new URL(url); if (u.hostname.includes("youtu.be")) return u.pathname.slice(1); if (u.searchParams.get("v")) return u.searchParams.get("v"); const m = u.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/); return m ? m[2] : null; } catch (_) { return null; }
}
