(async () => {
  await TMP.mount("upcoming");
  const list = await TMP.loadJSON("data/upcoming.json");
  const u = list.find((x) => x.id === TMP.param("id"));
  const el = document.getElementById("detail");
  if (!u) { el.innerHTML = `<div class="card empty">Phone not found. <a href="upcoming.html">Back to list</a></div>`; return; }
  document.title = `${u.name} leaks & launch date · Track My Phone`;
  const e = TMP.esc;

  const specs = Object.entries(u.specs || {})
    .map(([k, v]) => `<tr><th>${e(k)}</th><td>${e(v)}</td></tr>`).join("");

  const updates = [...(u.updates || [])].sort((a, b) => b.date.localeCompare(a.date))
    .map((n) => `<li>
      <div class="when">${TMP.fmtDate(n.date)} · ${e((n.type || "news").toUpperCase())}</div>
      <div class="ttl">${e(n.title)}</div>
      ${n.text ? `<div>${e(n.text)}</div>` : ""}
      ${n.source ? `<a class="small" href="${e(n.source)}" target="_blank" rel="noopener nofollow">Source ↗</a>` : ""}
    </li>`).join("");

  el.innerHTML = `
    <p class="small"><a href="upcoming.html">← All upcoming phones</a></p>
    <div class="detail-head">
      <div class="img-box"><img src="${e(u.image)}" alt="${e(u.name)}"></div>
      <div>
        <div class="muted" style="font-weight:700">${e(u.brand)}</div>
        <h1>${e(u.name)}</h1>
        <p><span class="pill status-${u.status}">${TMP.statusLabel[u.status] || u.status}</span></p>
        <p class="muted">${e(u.summary || "")}</p>
        <div class="stats">
          <div class="card stat"><div class="label">Launch</div><div class="value" style="font-size:1.05rem">${e(u.expectedLaunch || "TBA")}</div></div>
          <div class="card stat"><div class="label">Expected India price</div><div class="value" style="font-size:1.05rem">${u.expectedPrice ? "~" + TMP.inr(u.expectedPrice) : "TBA"}</div></div>
        </div>
      </div>
    </div>
    <div class="grid grid-2 section">
      <div class="card pad"><h2>Leaked / known specs</h2><table class="specs">${specs || "<tr><td>TBA</td></tr>"}</table></div>
      <div class="card pad"><h2>Leaks &amp; news</h2>${updates ? `<ul class="timeline">${updates}</ul>` : `<p class="muted">No updates yet.</p>`}</div>
    </div>
    <section class="section" id="mediaSec">
      <h2>Images, videos &amp; tweets</h2>
      <div class="media-grid" id="media"></div>
    </section>`;

  renderMedia(u.media || []);
})();

/* media item formats (in data/upcoming.json):
   { "type": "youtube", "url": "https://www.youtube.com/watch?v=XXXX" }
   { "type": "tweet",   "url": "https://x.com/user/status/123" }
   { "type": "image",   "src": "images/media/file.jpg", "caption": "Leaked render" }   */
function renderMedia(items) {
  const box = document.getElementById("media");
  if (!items.length) { box.innerHTML = `<p class="muted">No media added yet.</p>`; return; }
  const e = TMP.esc;
  let hasTweet = false;
  box.innerHTML = items.map((m) => {
    if (m.type === "youtube") {
      const id = ytId(m.url);
      return id ? `<div><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${e(id)}" title="${e(m.caption || "Video")}" loading="lazy" allowfullscreen></iframe></div>${m.caption ? `<div class="muted small" style="padding-top:6px">${e(m.caption)}</div>` : ""}</div>` : "";
    }
    if (m.type === "tweet") {
      hasTweet = true;
      const url = String(m.url).replace("://x.com/", "://twitter.com/");
      return `<div class="card pad"><blockquote class="twitter-tweet" data-dnt="true"><a href="${e(url)}">View post on X</a></blockquote></div>`;
    }
    if (m.type === "image") {
      return `<figure class="media-img" style="margin:0"><img src="${e(m.src)}" alt="${e(m.caption || "")}" loading="lazy">${m.caption ? `<figcaption>${e(m.caption)}</figcaption>` : ""}</figure>`;
    }
    if (m.type === "link") {
      return `<a class="card pad" href="${e(m.url)}" target="_blank" rel="noopener nofollow">${e(m.caption || m.url)} ↗</a>`;
    }
    return "";
  }).join("");
  if (hasTweet) {
    const s = document.createElement("script");
    s.src = "https://platform.twitter.com/widgets.js"; s.async = true;
    document.body.appendChild(s);
  }
}

function ytId(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1);
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const m = u.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/);
    return m ? m[2] : null;
  } catch (_) { return null; }
}
