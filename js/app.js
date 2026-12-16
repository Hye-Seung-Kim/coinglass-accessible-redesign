/* CoinGlass Accessible — prototype app.
   Plain script (no build step) so it also runs from file://. */
(function () {
  "use strict";
  const D = window.CG_DATA;
  const OBS = D.observations;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const MINUS = "−";
  const isPhone = () => window.matchMedia("(max-width: 760px)").matches;
  const embedded = window.parent !== window;

  const state = {
    route: "dashboard",
    decoder: "oi", decoderOpen: true,
    snapshot: "heatmap",
    assetSort: { key: "oiN", dir: "desc" },
    stars: new Set(),
    view: "chart", idx: 6, pct: false, exchange: "all", currency: "USD",
    stockView: "heatmap", stockSort: { key: "cap", dir: "desc" }, heatFocus: 0, stockSel: null,
    breakdownOpen: false
  };
  let firstRender = true;
  let clickedKey = null; // Safari doesn't focus buttons on click; restore to the control that was used.

  /* ── Messaging to the test harness ───────────────────────────── */
  function post(msg) {
    if (!embedded) return;
    try { window.parent.postMessage(Object.assign({ cg: true }, msg), "*"); } catch (e) { /* ignore */ }
  }

  /* ── Formatting ───────────────────────────── */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const usd = (n) => "$" + n.toLocaleString("en-US");
  const pctStr = (p, digits) => (p > 0 ? "+" : p < 0 ? MINUS : "") + Math.abs(p).toFixed(digits == null ? 2 : digits) + "%";
  function change(p, opts) {
    opts = opts || {};
    const dir = p > 0 ? "up" : p < 0 ? "down" : "flat";
    const arrow = p > 0 ? "↑" : p < 0 ? "↓" : "→";
    const word = p > 0 ? "up" : p < 0 ? "down" : "unchanged";
    const text = opts.text || pctStr(p, opts.digits);
    const spoken = opts.spoken || (word + " " + Math.abs(p).toFixed(opts.digits == null ? 2 : opts.digits) + " percent");
    return `<span class="${dir}${opts.cls ? " " + opts.cls : ""}"><span aria-hidden="true">${arrow} ${text}</span><span class="sr-only">${esc(spoken)}</span></span>`;
  }
  const pctChange = (a, b) => ((b - a) / a) * 100;
  const when = (o) => `${o.date}, ${o.time} UTC`;
  const whenDot = (o) => `${o.date} · ${o.time}`;

  /* Explorer series derived from filters */
  function exchangeShare() { return D.exchanges.find((e) => e.id === state.exchange).share; }
  function oiVal(o) {
    const usdB = o.oi * exchangeShare();
    return state.currency === "USD" ? usdB : (usdB * 1e9) / o.price;
  }
  function oiFmt(v) {
    return state.currency === "USD" ? "$" + v.toFixed(2) + "B" : Math.round(v).toLocaleString("en-US") + " BTC";
  }
  function oiSpoken(v) {
    return state.currency === "USD" ? "$" + v.toFixed(2) + " billion" : Math.round(v).toLocaleString("en-US") + " bitcoin";
  }
  const oiUnit = () => (state.currency === "USD" ? "USD" : "BTC");
  function obsSentence(i) {
    const o = OBS[i];
    return `Observation ${i + 1} of ${OBS.length}. ${when(o)}. BTC price ${usd(o.price)}. Open interest ${oiSpoken(oiVal(o))}.`;
  }

  /* ── Announcements ───────────────────────────── */
  let liveTimer;
  function announce(text) {
    const live = $("#live");
    live.textContent = "";
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { live.textContent = text; }, 60);
    post({ type: "announce", text });
  }
  let toastTimer;
  function toast(text) {
    const t = $("#toast");
    t.textContent = text;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 4200);
    post({ type: "announce", text });
  }

  /* ── Router ───────────────────────────── */
  const TITLES = { dashboard: "Global Asset Data Analytics", explorer: "BTC open interest", lens: "Interpretation Lens", stocks: "US Stock Market Overview" };
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, "");
    const [path, query] = h.split("?");
    const params = new URLSearchParams(query || "");
    const route = TITLES[path] ? path : "dashboard";
    state.route = route;
    if (route === "explorer") {
      if (params.has("view") && ["chart", "table", "summary"].includes(params.get("view"))) state.view = params.get("view");
      if (params.has("i")) state.idx = clamp(parseInt(params.get("i"), 10) || 0, 0, OBS.length - 1);
      if (params.has("pct")) state.pct = params.get("pct") === "1";
    }
    if (route === "stocks" && params.has("view")) state.stockView = params.get("view") === "list" ? "list" : "heatmap";
    if (route === "dashboard" && params.has("decoder") && D.decoder[params.get("decoder")]) { state.decoder = params.get("decoder"); state.decoderOpen = true; }
  }
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  window.addEventListener("hashchange", () => { if (!location.hash.startsWith("#/")) return; parseHash(); render(true); });
  // Skip link: move focus to <main> without touching the hash router.
  document.addEventListener("click", (e) => {
    const skip = e.target.closest(".skip-link");
    if (!skip) return;
    e.preventDefault();
    const main = $("#main");
    main.focus();
    main.scrollIntoView({ block: "start" });
  }, true);

  /* ── Render shell ───────────────────────────── */
  function render(routeChanged) {
    const activeKey = clickedKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.key);
    clickedKey = null;
    const main = $("#main");
    main.innerHTML = VIEWS[state.route]();
    document.title = `${TITLES[state.route]} · CoinGlass accessible prototype`;
    syncChrome();
    afterRender();
    if (routeChanged && !firstRender) {
      closeMenus();
      const h1 = $("h1", main);
      if (h1) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); }
      window.scrollTo(0, 0);
      announce(`${TITLES[state.route]} page`);
    } else if (activeKey) {
      const el = $(`[data-key="${activeKey}"]`);
      if (el) el.focus({ preventScroll: true });
    }
    firstRender = false;
    post({ type: "route", route: state.route, view: state.view, idx: state.idx, stockView: state.stockView });
  }

  function syncChrome() {
    const step = { dashboard: "1", explorer: "2", lens: "3" }[state.route];
    $("#steps").hidden = !step;
    $$("#steps a").forEach((a) => a.toggleAttribute("aria-current", false));
    if (step) $(`#steps a[data-step="${step}"]`).setAttribute("aria-current", "step");
    $$(".bottomnav a").forEach((a) => {
      const on = a.dataset.tab === state.route;
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const sectionFor = { dashboard: "market", explorer: "oi", lens: "oi", stocks: "stocks" }[state.route];
    $$("#mainnav .navbtn").forEach((b) => {
      if (b.dataset.menu === sectionFor) b.classList.add("is-section"); else b.classList.remove("is-section");
      if (b.tagName === "A") { if (b.dataset.menu === sectionFor) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
    });
  }

  /* ── Top navigation: disclosure menus (Enter/Space open · ↓ into menu · Esc close) ── */
  function buildNav() {
    const ul = $("#mainnav");
    const chev = `<svg class="chev" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    ul.innerHTML = D.menus.map((m) => {
      if (!m.groups) {
        return `<li class="mainnav__item"><a class="navbtn" data-menu="${m.id}" href="${m.href || "#"}" ${m.href ? "" : 'data-unbuilt="' + esc(m.label) + '"'}>${esc(m.label)}</a></li>`;
      }
      const groups = m.groups.map((g, gi) => `
        <div>
          <p class="submenu__title" id="sm-${m.id}-${gi}">${esc(g.title)}</p>
          <ul aria-labelledby="sm-${m.id}-${gi}">
            ${g.items.map((it) => {
              const href = D.builtRoutes[it];
              return `<li><a class="submenu__link" href="${href || "#"}" ${href ? "" : 'data-unbuilt="' + esc(it) + '"'}>${esc(it)}${href ? "" : '<span class="sr-only">, </span><span class="tag">Not in prototype</span>'}</a></li>`;
            }).join("")}
          </ul>
        </div>`).join("");
      return `<li class="mainnav__item" data-menu-item="${m.id}">
        <button class="navbtn" type="button" data-menu="${m.id}" aria-expanded="false" aria-controls="menu-${m.id}">${esc(m.label)}${chev}</button>
        <div class="submenu" id="menu-${m.id}" hidden>
          <div class="submenu__groups">${groups}</div>
          <p class="submenu__keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>move</span><span><kbd>Enter</kbd>open</span><span><kbd>Tab</kbd>next group</span><span><kbd>Esc</kbd>close</span></p>
        </div>
      </li>`;
    }).join("");

    $$("#mainnav button.navbtn").forEach((btn) => {
      const item = btn.parentElement;
      const panel = $(".submenu", item);
      btn.addEventListener("click", () => toggleMenu(btn, btn.getAttribute("aria-expanded") !== "true"));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); toggleMenu(btn, true); focusMenuLink(panel, 0); }
        if (e.key === "ArrowUp") { e.preventDefault(); toggleMenu(btn, true); focusMenuLink(panel, -1); }
        if (e.key === "Escape") { toggleMenu(btn, false); }
      });
      panel.addEventListener("keydown", (e) => {
        const links = $$(".submenu__link", panel);
        const i = links.indexOf(document.activeElement);
        if (e.key === "ArrowDown") { e.preventDefault(); links[(i + 1) % links.length].focus(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
        else if (e.key === "Home") { e.preventDefault(); links[0].focus(); }
        else if (e.key === "End") { e.preventDefault(); links[links.length - 1].focus(); }
        else if (e.key === "Escape") { e.preventDefault(); toggleMenu(btn, false); btn.focus(); }
        else if (e.key === "Tab") {
          // Tab = next group, Shift+Tab = previous group. Past the last group, Tab leaves the menu as usual.
          const groups = $$(".submenu__groups > div", panel);
          const g = groups.findIndex((d) => d.contains(document.activeElement));
          const next = g + (e.shiftKey ? -1 : 1);
          if (g >= 0 && next >= 0 && next < groups.length) {
            e.preventDefault();
            $(".submenu__link", groups[next]).focus();
          } else if (e.shiftKey && g === 0) {
            e.preventDefault(); btn.focus();
          } else if (!e.shiftKey && g === groups.length - 1) {
            // Leave the menu: close it and go to the next top-level item.
            e.preventDefault();
            toggleMenu(btn, false);
            const nextItem = item.nextElementSibling && $(".navbtn", item.nextElementSibling);
            (nextItem || $(".topbar__login") || btn).focus();
          }
        }
      });
      item.addEventListener("focusout", (e) => { if (!item.contains(e.relatedTarget)) toggleMenu(btn, false); });
      // Mouse hover still works, but is no longer the only way in.
      let hoverTimer;
      item.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { clearTimeout(hoverTimer); toggleMenu(btn, true); } });
      item.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hoverTimer = setTimeout(() => { if (!item.contains(document.activeElement)) toggleMenu(btn, false); }, 160); } });
    });
  }
  function focusMenuLink(panel, i) {
    const links = $$(".submenu__link", panel);
    (i < 0 ? links[links.length - 1] : links[i]).focus();
  }
  function toggleMenu(btn, open) {
    if (open) closeMenus(btn);
    btn.setAttribute("aria-expanded", String(open));
    $("#" + btn.getAttribute("aria-controls")).hidden = !open;
  }
  function closeMenus(except) {
    $$("#mainnav button.navbtn[aria-expanded='true']").forEach((b) => { if (b !== except) toggleMenu(b, false); });
  }
  document.addEventListener("click", (e) => { if (!e.target.closest(".mainnav__item")) closeMenus(); });

  /* ── Dashboard ───────────────────────────── */
  const METRICS = [
    { id: "price", label: "BTC price", value: "$77,800", change: change(-2.51, { text: `${MINUS}$2,000 (${MINUS}2.51%)`, spoken: "down $2,000, 2.51 percent" }), meta: "Over the same 24-hour sample period." },
    { id: "oi", label: "BTC open interest", value: "$54.00B", change: change(3.85, { text: "+$2.00B (+3.85%)", spoken: "up $2.00 billion, 3.85 percent" }), meta: "Over the same 24-hour sample period." },
    { id: "funding", label: "BTC funding rate", value: "+0.008%", change: `<span class="muted">Illustrative interval rate</span>`, meta: "Payment convention matters." }
  ];

  function decoderBody(id, headingTag, headingId) {
    const d = D.decoder[id];
    return `
      <p class="eyebrow eyebrow--accent">Understand the metric</p>
      <${headingTag} class="decoder__title" id="${headingId}">${esc(d.title)}</${headingTag}>
      <section aria-labelledby="${headingId}-what"><h3 id="${headingId}-what">What is it?</h3><p>${esc(d.what)}</p></section>
      <section aria-labelledby="${headingId}-here"><h3 id="${headingId}-here">What does it mean here?</h3>
        <p class="decoder__compare num">${esc(d.compare)}</p><p>${esc(d.means)}</p></section>
      <section class="decoder__limits" aria-labelledby="${headingId}-cant"><h3 id="${headingId}-cant">What can’t it tell you?</h3><p>${esc(d.cant)}</p></section>`;
  }

  function VIEWS_dashboard() {
    const s = state.assetSort;
    const assets = D.assets.slice().sort((a, b) => (s.dir === "asc" ? 1 : -1) * ((a[s.key] > b[s.key]) - (a[s.key] < b[s.key])));
    const th = (key, label, n) => {
      const sorted = s.key === key;
      const arrow = sorted ? (s.dir === "desc" ? "↓" : "↑") : "";
      return `<th scope="col" class="${n ? "n" : ""}" ${sorted ? `aria-sort="${s.dir === "desc" ? "descending" : "ascending"}"` : ""}>
        <button class="sortbtn" type="button" data-action="sort-assets" data-sort="${key}" data-key="sort-${key}">${label}<span aria-hidden="true">${arrow}</span></button></th>`;
    };
    const cards = METRICS.map((m) => {
      const on = state.decoderOpen && state.decoder === m.id;
      return `<article class="card metric${on ? " is-active" : ""}" aria-labelledby="m-${m.id}">
        <div class="metric__head"><h2 class="metric__label" id="m-${m.id}" style="font-size:var(--fs-label);font-weight:400">${m.label}</h2>
          <button class="explain-btn" type="button" data-action="explain" data-metric="${m.id}" data-key="explain-${m.id}" aria-pressed="${on}" aria-controls="decoder" aria-label="Explain ${m.label}">Explain</button></div>
        <p class="metric__value num">${m.value}</p>
        <p class="metric__change">${m.change}</p>
        <p class="metric__meta">${m.meta}</p>
      </article>`;
    }).join("");

    const tiles = [
      { s: "BTC", c: -2.51, big: true }, { s: "ETH", c: -1.84 }, { s: "XRP", c: -0.96 }, { s: "SOL", c: 1.32 }, { s: "DOGE", c: 0.64 }
    ];
    const snapshotBody = state.snapshot === "heatmap"
      ? `<ul class="tiles" aria-label="Market snapshot, 24-hour change">${tiles.map((t) => `<li class="tile ${t.c > 0 ? "tile--up" : "tile--down"}${t.big ? " tile--big" : ""}"><span>${t.s}</span><span class="chg">${change(t.c)}</span></li>`).join("")}</ul>
         <p class="caption" style="margin-top:var(--s3)">Tile area is illustrative · Every 24h change has a sign and direction.</p>`
      : `<div class="table-wrap" style="margin-top:0"><table><caption class="sr-only">Market snapshot, 24-hour change</caption>
          <thead><tr><th scope="col">Asset</th><th scope="col" class="n">Change (24h)</th></tr></thead>
          <tbody>${tiles.map((t) => `<tr><th scope="row">${t.s}</th><td class="n">${change(t.c)}</td></tr>`).join("")}</tbody></table></div>`;

    const decoder = state.decoderOpen ? `
      <aside class="card decoder only-desktop" id="decoder" tabindex="-1" aria-labelledby="decoder-label">
        <div class="decoder__head"><p class="decoder__name" id="decoder-label">Metric Decoder</p>
          <button class="iconbtn" type="button" data-action="close-decoder" data-key="close-decoder" aria-label="Close Metric Decoder"><span aria-hidden="true">×</span></button></div>
        <div class="decoder-anim" data-anim="${state.decoder}">${decoderBody(state.decoder, "h2", "dec")}
          <a class="btn btn--primary btn--block" href="#/explorer" data-key="dec-explore">Explore BTC open interest</a>
          <p class="caption">${esc(D.decoder[state.decoder].note)}</p></div>
      </aside>` : "";

    return `
      <div class="page-head">
        <div><p class="mobile-sample only-mobile">Sample data · Dec 10–11 · UTC</p>
          <h1>Global Asset Data Analytics</h1><p>Your market overview, with context behind the numbers.</p></div>
        <p class="sample-pill">Sample data · Dec 10–11, 2026 · UTC</p>
      </div>
      <div class="grid-main${state.decoderOpen ? "" : " is-wide"}">
        <div class="stack">
          <div class="metrics">${cards}</div>
          <article class="card only-mobile" aria-labelledby="mm-title">
            <h2 id="mm-title" style="font-size:var(--fs-body)">What does open interest mean?</h2>
            <p class="muted" style="margin-top:var(--s1)">Read the definition, current change and limits beside the metric.</p>
            <button class="btn btn--secondary btn--block" style="margin-top:var(--s4)" type="button" data-action="explain-sheet" data-metric="oi" data-key="explain-sheet">Explain open interest</button>
          </article>
          <div class="row-2">
            <article class="card story" aria-labelledby="story-title">
              <p class="eyebrow">BTC · Selected period</p>
              <h2 id="story-title">Two metrics. Different moves.</h2>
              <p>Price fell while USD open interest rose. Explore the facts, then check what the comparison cannot establish.</p>
              <p class="story__pair"><span>BTC price ${change(-2.51)}</span><span>OI ${change(3.85)}</span></p>
              <a class="btn btn--secondary" href="#/explorer?pct=1" data-key="explore-rel">Explore the relationship</a>
            </article>
            <article class="card" aria-labelledby="snap-title">
              <div class="snapshot__head"><h2 id="snap-title">Market snapshot</h2>
                <div class="seg" role="group" aria-label="Snapshot view">
                  <button type="button" data-action="snapshot" data-v="heatmap" data-key="snap-heatmap" aria-pressed="${state.snapshot === "heatmap"}">Heatmap</button>
                  <button type="button" data-action="snapshot" data-v="list" data-key="snap-list" aria-pressed="${state.snapshot === "list"}">List</button>
                </div></div>
              ${snapshotBody}
            </article>
          </div>
          <section class="card" aria-labelledby="gad-title">
            <h2 id="gad-title">Global asset data</h2>
            <div class="table-wrap">
              <table>
                <caption class="caption" style="padding:var(--s3) var(--s4)">Illustrative crypto asset data · USD · Dec 11, 2026, 12:00 UTC</caption>
                <thead><tr>
                  <th scope="col" style="width:48px"><span class="sr-only">Favorite</span><span aria-hidden="true">☆</span></th>
                  <th scope="col" style="width:40px">#</th>
                  <th scope="col">Asset</th>
                  ${th("priceN", "Price (USD)", true)}${th("chg", "Price (24h)", true)}
                  <th scope="col" class="n hide-sm">${`<button class="sortbtn" type="button" data-action="sort-assets" data-sort="volN" data-key="sort-volN">Volume (24h)<span aria-hidden="true">${s.key === "volN" ? (s.dir === "desc" ? "↓" : "↑") : ""}</span></button>`}</th>
                  ${th("oiN", "Open interest", true)}
                </tr></thead>
                <tbody>${assets.map((a, i) => {
                  const fav = state.stars.has(a.sym);
                  return `<tr>
                    <td><button class="star" type="button" data-action="star" data-sym="${a.sym}" data-key="star-${a.sym}" aria-pressed="${fav}" aria-label="Watchlist: ${a.sym}"><span aria-hidden="true">${fav ? "★" : "☆"}</span></button></td>
                    <td>${i + 1}</td>
                    <th scope="row"><span class="asset"><span class="asset__badge" aria-hidden="true">${a.sym[0]}</span><span>${a.sym}<span class="asset__name">${a.name}</span></span></span></th>
                    <td class="n">${a.price}</td><td class="n">${change(a.chg)}</td><td class="n hide-sm">${a.vol}</td><td class="n">${a.oi}</td>
                  </tr>`;
                }).join("")}</tbody>
              </table>
            </div>
          </section>
        </div>
        ${decoder}
      </div>`;
  }

  /* ── Explorer ───────────────────────────── */
  function seriesStats() {
    const vals = OBS.map(oiVal);
    return { vals, oiPct: pctChange(vals[0], vals[vals.length - 1]), pricePct: pctChange(OBS[0].price, OBS[OBS.length - 1].price) };
  }
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function axisFmt(v, kind) {
    if (kind === "price") return (v / 1000).toFixed(1) + "K";
    if (state.currency === "USD") return (kind === "cap" ? "$" : "") + (Number.isInteger(v) ? v : v.toFixed(1)) + "B";
    if (kind === "cap") return Math.round(v / 1000).toLocaleString("en-US") + "K BTC";
    return Math.round(v / 1000) + "K";
  }

  function chartSVG() {
    const phone = isPhone();
    const W = phone ? 360 : 1000, L = phone ? 44 : 64, R = phone ? 8 : 24;
    const pad = phone ? 16 : 40;
    const n = OBS.length;
    const x = (i) => L + pad + (i * (W - L - R - pad * 2)) / (n - 1);
    const bw = Math.min(52, (x(1) - x(0)) * 0.55);
    const st = seriesStats();
    const sel = state.idx;
    let svg = "";
    let H;
    if (!state.pct) {
      H = 470;
      // Price panel
      const pr = OBS.map((o) => o.price);
      const pLo = Math.floor((Math.min.apply(null, pr) - 300) / 500) * 500;
      const pHi = Math.ceil((Math.max.apply(null, pr) + 300) / 500) * 500;
      const py = (v) => 50 + ((pHi - v) / (pHi - pLo)) * 140;
      const pTicks = [pHi, (pHi + pLo) / 2, pLo];
      svg += `<text class="ttl" x="${phone ? 0 : L}" y="20">BTC price · USD — solid line</text>`;
      pTicks.forEach((t) => { svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${py(t)}" y2="${py(t)}"/><text x="${L - 8}" y="${py(t) + 4}" text-anchor="end">${axisFmt(t, "price")}</text>`; });
      svg += `<polyline class="price" points="${OBS.map((o, i) => `${x(i)},${py(o.price)}`).join(" ")}"/>`;
      svg += `<circle class="dot" cx="${x(sel)}" cy="${py(OBS[sel].price)}" r="5"/>`;
      // OI bars (truncated baseline, stated in caption)
      const v = st.vals;
      const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
      const step = niceStep((hi - lo) / 2);
      const base = Math.floor((lo - (hi - lo) * 0.9) / step) * step;
      const top = Math.ceil((hi + step * 0.01) / step) * step;
      const by = (val) => 270 + ((top - val) / (top - base)) * 130;
      svg += `<text class="ttl" x="${phone ? 0 : L}" y="242">Open interest · ${state.currency === "USD" ? "USD billions" : "BTC thousands"} — bars</text>`;
      [top, (top + base) / 2, base].forEach((t) => { svg += `<line class="grid" x1="${L}" x2="${W - R}" y1="${by(t)}" y2="${by(t)}"/><text x="${L - 8}" y="${by(t) + 4}" text-anchor="end">${axisFmt(t, "oi")}</text>`; });
      v.forEach((val, i) => { svg += `<rect class="bar${i === sel ? " is-sel" : ""}" x="${x(i) - bw / 2}" y="${by(val)}" width="${bw}" height="${by(base) - by(val)}" rx="2"/>`; });
      svg += `<line class="cursor" x1="${x(sel)}" x2="${x(sel)}" y1="40" y2="402"/>`;
      chartSVG.base = base;
    } else {
      H = phone ? 420 : 400;
      const pp = OBS.map((o) => pctChange(OBS[0].price, o.price));
      const op = st.vals.map((v) => pctChange(st.vals[0], v));
      const m = Math.max(4, Math.ceil(Math.max.apply(null, pp.concat(op).map(Math.abs))));
      const y = (p) => (phone ? 64 : 50) + ((m - p) / (2 * m)) * 280;
      svg += `<text class="ttl" x="${phone ? 0 : L}" y="20">Change from Dec 10, 12:00 · %</text>`;
      svg += phone
        ? `<g transform="translate(${L},30)"><line class="price" x1="0" x2="24" y1="6" y2="6"/><text x="30" y="10">Price (solid)</text><line class="oi-line" x1="130" x2="154" y1="6" y2="6"/><text x="160" y="10">OI (dashed)</text></g>`
        : `<g transform="translate(${W - R - 300},10)"><line class="price" x1="0" x2="28" y1="6" y2="6"/><text x="36" y="10">BTC price (solid)</text><line class="oi-line" x1="150" x2="178" y1="6" y2="6"/><text x="186" y="10">Open interest (dashed)</text></g>`;
      [m, m / 2, 0, -m / 2, -m].forEach((t) => { svg += `<line class="${t === 0 ? "zero" : "grid"}" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t > 0 ? "+" : t < 0 ? MINUS : ""}${Math.abs(t)}%</text>`; });
      svg += `<polyline class="price" points="${pp.map((p, i) => `${x(i)},${y(p)}`).join(" ")}"/>`;
      svg += `<polyline class="oi-line" points="${op.map((p, i) => `${x(i)},${y(p)}`).join(" ")}"/>`;
      svg += `<line class="cursor" x1="${x(sel)}" x2="${x(sel)}" y1="40" y2="${y(-m)}"/>`;
      svg += `<circle class="dot" cx="${x(sel)}" cy="${y(pp[sel])}" r="5"/><rect class="dot-oi" x="${x(sel) - 5}" y="${y(op[sel]) - 5}" width="10" height="10"/>`;
    }
    const axisY = H - 40;
    OBS.forEach((o, i) => {
      if (phone && i % 2 === 1 && i !== sel) return;
      if (!(phone && i % 2 === 1 && i !== sel)) svg += `<text x="${x(i)}" y="${axisY}" text-anchor="middle" ${i === sel ? 'style="fill:var(--text-primary);font-weight:600"' : ""}>${o.time}</text>`;
      const showDate = phone ? (i === 0 || i === n - 1) : (i === 0 || o.date !== OBS[i - 1].date);
      if (showDate) svg += `<text x="${x(i)}" y="${axisY + 18}" text-anchor="middle">${o.date}</text>`;
    });
    if (!phone) svg += `<text x="${W - R}" y="${axisY + 18}" text-anchor="end">UTC</text>`;
    const desc = state.pct
      ? `Both series start at 0%. BTC price ends at ${pctStr(st.pricePct)}. Open interest ends at ${pctStr(st.oiPct)}. Selected: ${when(OBS[sel])}.`
      : `Price ${OBS[n - 1].price < OBS[0].price ? "fell" : "rose"} from ${usd(OBS[0].price)} to ${usd(OBS[n - 1].price)} while open interest ${st.vals[n - 1] >= st.vals[0] ? "rose" : "fell"} from ${oiFmt(st.vals[0])} to ${oiFmt(st.vals[n - 1])}. Selected: ${when(OBS[sel])}.`;
    const chartTitle = `Chart of BTC price and ${state.currency === "USD" ? "USD" : "BTC-denominated"} open interest${state.pct ? ", percent change" : ""}, Dec 10–11, 2026, ${n} observations every 4 hours`;
    const hits = OBS.map((o, i) => {
      const left = ((x(i) - (x(1) - x(0)) / 2) / W) * 100;
      const width = ((x(1) - x(0)) / W) * 100;
      return `<button class="chart__hit" type="button" tabindex="-1" aria-hidden="true" data-action="pick" data-i="${i}" style="position:absolute;top:0;bottom:12%;left:${left}%;width:${width}%"></button>`;
    }).join("");
    return `<figure class="chart">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="chart-t chart-d"><title id="chart-t">${esc(chartTitle)}</title><desc id="chart-d">${esc(desc)} Exact values are in the Table view.</desc>${svg}</svg>
      <div aria-hidden="true">${hits}</div>
    </figure>`;
  }

  function explorerViewBody() {
    const st = seriesStats();
    const n = OBS.length;
    if (state.view === "chart") return chartSVG();
    if (state.view === "table") {
      return `<div class="table-wrap"><table>
        <caption class="caption" style="padding:var(--s3) var(--s4)">All ${n} sample observations · Four-hour intervals · UTC${state.exchange !== "all" ? " · " + esc(D.exchanges.find((e) => e.id === state.exchange).name) : ""}</caption>
        <thead><tr><th scope="col">Date &amp; time (UTC)</th><th scope="col" class="n">BTC price (USD)</th><th scope="col" class="n">Open interest (${oiUnit()})</th>${isPhone() ? "" : '<th scope="col">Explore</th>'}</tr></thead>
        <tbody>${OBS.map((o, i) => {
          const on = i === state.idx;
          if (isPhone()) {
            return `<tr class="${on ? "is-selected" : ""}"><th scope="row"><button class="rowbtn" type="button" data-action="pick" data-i="${i}" data-key="sel-${i}" aria-pressed="${on}">${whenDot(o)}${on ? '<span class="rowbtn__tag"><span class="sr-only">, </span>Selected</span>' : ""}</button></th><td class="n">${usd(o.price)}</td><td class="n">${oiFmt(st.vals[i])}</td></tr>`;
          }
          return `<tr class="${on ? "is-selected" : ""}"><th scope="row">${whenDot(o)}</th><td class="n">${usd(o.price)}</td><td class="n">${oiFmt(st.vals[i])}</td>
            <td><button class="selbtn" type="button" data-action="pick" data-i="${i}" data-key="sel-${i}" aria-pressed="${on}" aria-label="${on ? "Selected" : "Select date"}: ${whenDot(o)}">${on ? "Selected" : "Select date"}</button></td></tr>`;
        }).join("")}</tbody></table></div>`;
    }
    // Summary
    const hiPrice = OBS.reduce((a, o) => (o.price > a.price ? o : a));
    const loOi = st.vals.reduce((a, v, i) => (v < st.vals[a] ? i : a), 0);
    return `<div class="summary">
      <p class="summary__lead" style="margin-top:var(--s5)">Over 24 hours, BTC price fell ${Math.abs(st.pricePct).toFixed(2)}% while open interest ${st.oiPct >= 0 ? "rose" : "fell"} ${Math.abs(st.oiPct).toFixed(2)}%${state.currency === "BTC" ? " in BTC terms" : ""}.</p>
      <div class="facts">
        <div class="fact"><p class="fact__label">BTC price</p><p class="fact__value">${usd(OBS[0].price)} → ${usd(OBS[n - 1].price)}</p>
          <p class="fact__chg">${change(st.pricePct, { text: `${MINUS}$2,000`, spoken: "down $2,000" })} · Sample high: ${usd(hiPrice.price)} at ${hiPrice.date}, ${hiPrice.time}</p></div>
        <div class="fact"><p class="fact__label">Open interest</p><p class="fact__value">${oiFmt(st.vals[0])} → ${oiFmt(st.vals[n - 1])}</p>
          <p class="fact__chg">${change(st.oiPct)} · Sample low: ${oiFmt(st.vals[loOi])} at ${OBS[loOi].date}, ${OBS[loOi].time}</p></div>
      </div>
      <p class="note" style="margin-top:var(--s4)">Seven observations are not continuous market coverage. The combined change does not establish cause or future price direction.</p>
      <h3>All ${n} observations</h3>
      <ul class="obslist">${OBS.map((o, i) => `<li><span>${whenDot(o)} UTC</span><span>${usd(o.price)} · ${oiFmt(st.vals[i])} OI</span></li>`).join("")}</ul>
    </div>`;
  }

  function dateExplorer() {
    const i = state.idx, o = OBS[i], n = OBS.length;
    const v = oiVal(o);
    return `<div class="dateex" role="group" aria-labelledby="dx-label">
      <div class="dateex__top"><label id="dx-label" for="dx-range">Explore by date</label><p class="caption" id="dx-help">← / → previous / next · Home / End endpoints</p></div>
      <div class="dateex__row">
        <button class="btn" type="button" data-action="step" data-d="-1" data-key="dx-prev" aria-disabled="${i === 0}">Previous</button>
        <input class="range" id="dx-range" type="range" min="1" max="${n}" step="1" value="${i + 1}" data-key="dx-range"
          aria-describedby="dx-help" aria-valuetext="${esc(`${i + 1} of ${n}. ${when(o)}. BTC price ${usd(o.price)}. Open interest ${oiSpoken(v)}.`)}">
        <button class="btn" type="button" data-action="step" data-d="1" data-key="dx-next" aria-disabled="${i === n - 1}">Next</button>
      </div>
      <dl class="dateex__readout">
        <div><dt>Observation ${i + 1} of ${n}</dt><dd>${when(o)}</dd></div>
        <div><dt>BTC price · USD</dt><dd>${usd(o.price)}</dd></div>
        <div><dt>Open interest · ${oiUnit()}</dt><dd>${oiFmt(v)}</dd></div>
      </dl>
    </div>`;
  }

  function filterControls(prefix) {
    return `
      <div class="field field--wide"><label for="${prefix}ex">Exchange coverage</label>
        <select class="select" id="${prefix}ex" data-action="exchange" data-key="${prefix}ex">${D.exchanges.map((e) => `<option value="${e.id}" ${e.id === state.exchange ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></div>
      <div class="field" role="group" aria-labelledby="${prefix}tr"><span class="label" id="${prefix}tr">Time range</span><p class="readout">24 hours</p></div>
      <div class="field"><label for="${prefix}cur">Currency</label>
        <select class="select" id="${prefix}cur" data-action="currency" data-key="${prefix}cur">
          <option value="USD" ${state.currency === "USD" ? "selected" : ""}>USD</option>
          <option value="BTC" ${state.currency === "BTC" ? "selected" : ""}>BTC (coin terms)</option></select></div>`;
  }

  function lensAside() {
    const st = seriesStats();
    return `<aside class="card lens-panel" aria-labelledby="lp-title">
      <p class="eyebrow eyebrow--accent">Observe · Compare · Interpret</p>
      <h2 id="lp-title">Interpretation Lens</h2>
      <p class="muted" style="margin-top:var(--s3)">Start with facts. Keep the limits in view.</p>
      <section aria-labelledby="lp-facts"><h3 id="lp-facts" style="font-size:var(--fs-label);font-weight:500">Observed facts</h3>
        <p class="kv"><span>BTC price</span><strong>${change(st.pricePct)}</strong></p>
        <p class="kv"><span>Open interest${state.currency === "BTC" ? " (BTC)" : ""}</span><strong>${change(st.oiPct)}</strong></p>
        <p class="muted" style="margin-top:var(--s4)">Price fell as ${state.currency === "USD" ? "USD" : "BTC-denominated"} open interest rose over the same sample period.</p></section>
      <section aria-labelledby="lp-unk"><h3 id="lp-unk" style="font-size:var(--fs-label);font-weight:500">What remains unknown</h3>
        <ul class="bullets"><li>Why positions were opened or closed.</li><li>Who holds them, and at what leverage.</li><li>Where price will move next.</li></ul>
        <p class="note" style="margin-top:var(--s4)">Every futures contract has both a long and a short side. Higher OI does not mean “more shorts” or “more longs.”</p></section>
      <section aria-labelledby="lp-ctx"><h3 id="lp-ctx" style="font-size:var(--fs-label);font-weight:500">Add more context</h3>
        <p style="margin-top:var(--s2)">Compare funding, volume and exchange coverage before forming a view.</p>
        <a class="btn btn--primary btn--block" style="margin-top:var(--s5)" href="#/lens" data-key="open-lens">Open Interpretation Lens</a></section>
    </aside>`;
  }

  function VIEWS_explorer() {
    const st = seriesStats();
    const tabs = ["chart", "table", "summary"];
    const what = `What changed? Price decreased while ${state.currency === "USD" ? "USD" : "BTC-denominated"} open interest ${st.oiPct >= 0 ? "increased" : "decreased"}. This does not establish a future price direction.`;
    const body = explorerViewBody(); // sets chartSVG.base, used in the caption
    const cap2 = state.view !== "chart" ? "Sample data · Same seven observations in every view."
      : state.pct ? "Sample data · Both series start at 0% · Raw values remain in Table and date explorer."
      : `Sample data · OI bars start at ${axisFmt(chartSVG.base, "cap")} (truncated scale) · Exact values are available in Table.`;
    return `
      <div class="hero">
        <div><p class="mobile-sample only-mobile">Sample data · Dec 10–11 · UTC</p><h1>Bitcoin · BTC</h1><p class="muted">${D.period}</p></div>
        <div class="hero__metric"><p class="metric__label">BTC open interest · ${oiUnit()}</p><p class="metric__value num">${oiFmt(st.vals[OBS.length - 1])}</p><p class="metric__change">${change(st.oiPct)} <span class="muted">in 24h</span></p></div>
        <div class="hero__metric"><p class="metric__label">BTC price · USD</p><p class="metric__value num">$77,800</p><p class="metric__change">${change(-2.51, { text: `${MINUS}$2,000 (${MINUS}2.51%)`, spoken: "down $2,000, 2.51 percent" })} <span class="muted">in 24h</span></p></div>
      </div>
      <div class="grid-main">
        <section class="card explorer" aria-labelledby="ex-title">
          <div class="explorer__head"><h2 id="ex-title">BTC Open Interest Explorer</h2><p class="caption">Dec 10, 12:00 – Dec 11, 12:00 UTC · 2026</p></div>
          <div class="tabs" role="tablist" aria-label="Explorer view">
            ${tabs.map((t) => `<button role="tab" type="button" id="tab-${t}" aria-controls="panel-view" aria-selected="${state.view === t}" tabindex="${state.view === t ? 0 : -1}" data-action="tab" data-v="${t}" data-key="tab-${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}
          </div>
          <div class="filters only-desktop">${filterControls("f-")}
            ${state.view === "chart" ? `<button class="switch" type="button" role="switch" aria-checked="${state.pct}" data-action="pct" data-key="pct"><span class="switch__track" aria-hidden="true"></span>Compare as % change <span class="switch__state" aria-hidden="true">${state.pct ? "On" : "Off"}</span></button>` : ""}
          </div>
          <div class="chips">
            <button class="btn btn--secondary" type="button" data-action="coverage-sheet" data-key="chip-cov" aria-haspopup="dialog">Coverage · ${state.exchange === "all" ? "4 venues" : esc(D.exchanges.find((e) => e.id === state.exchange).name)}</button>
            <button class="btn btn--secondary" type="button" data-action="coverage-sheet" data-key="chip-period" aria-haspopup="dialog">24h · ${oiUnit()}</button>
            ${state.view === "chart" ? `<button class="switch" style="grid-column:1/-1" type="button" role="switch" aria-checked="${state.pct}" data-action="pct" data-key="pct-m"><span class="switch__track" aria-hidden="true"></span>Compare as % change <span class="switch__state" aria-hidden="true">${state.pct ? "On" : "Off"}</span></button>` : ""}
          </div>
          <p class="callout">${esc(what)}</p>
          ${state.exchange !== "all" ? `<p class="caption" style="margin-top:var(--s2)">Single-exchange view applies the final sample share (${(exchangeShare() * 100).toFixed(0)}%) to all seven observations. Illustrative only.</p>` : ""}
          <div id="panel-view" role="tabpanel" aria-labelledby="tab-${state.view}">${body}</div>
          <div id="dateex-slot">${dateExplorer()}</div>
          <p class="caption" style="margin-top:var(--s3)">${cap2}</p>
        </section>
        ${lensAside()}
      </div>`;
  }

  /* Update only the date-dependent parts so focus stays on the slider or button. */
  function updateDate(source) {
    const panel = $("#panel-view");
    if (panel) {
      const key = clickedKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.key);
      clickedKey = null;
      panel.innerHTML = explorerViewBody();
      if (key && panel.querySelector(`[data-key="${key}"]`) === null && /^sel-/.test(key)) {
        const el = $(`[data-key="sel-${state.idx}"]`); if (el) el.focus();
      } else if (key) { const el = $(`[data-key="${key}"]`, panel); if (el) el.focus(); }
    }
    const slot = $("#dateex-slot");
    if (slot) {
      const r = $("#dx-range");
      if (r && document.activeElement === r) {
        r.value = state.idx + 1;
        const o = OBS[state.idx];
        r.setAttribute("aria-valuetext", `${state.idx + 1} of ${OBS.length}. ${when(o)}. BTC price ${usd(o.price)}. Open interest ${oiSpoken(oiVal(o))}.`);
        const tmp = document.createElement("div"); tmp.innerHTML = dateExplorer();
        $(".dateex__readout", slot).replaceWith($(".dateex__readout", tmp));
        $('[data-key="dx-prev"]', slot).setAttribute("aria-disabled", state.idx === 0);
        $('[data-key="dx-next"]', slot).setAttribute("aria-disabled", state.idx === OBS.length - 1);
      } else {
        const key = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
        slot.innerHTML = dateExplorer();
        if (key && /^dx-/.test(key)) $(`[data-key="${key}"]`).focus();
      }
    }
    if (source !== "range") announce(obsSentence(state.idx));
    post({ type: "route", route: state.route, view: state.view, idx: state.idx });
  }
  function setIdx(i, source) {
    i = clamp(i, 0, OBS.length - 1);
    if (i === state.idx && source !== "range") { if (source === "step") announce(i === 0 ? "First observation. " + obsSentence(i) : "Last observation. " + obsSentence(i)); return; }
    state.idx = i;
    updateDate(source);
  }

  /* ── Lens ───────────────────────────── */
  function VIEWS_lens() {
    const note = safeGet("cg-note") || "";
    const ctxCard = (id, title, q) => `<article class="ctx" aria-labelledby="ctx-${id}"><h3 id="ctx-${id}">${title}</h3><p>${q}</p>
      <button class="btn btn--secondary" type="button" data-action="context" data-ctx="${id}" data-key="ctx-${id}" aria-haspopup="dialog" aria-label="Read the context: ${title}">Read the context</button></article>`;
    const W = 300;
    const pr = OBS.map((o) => o.price), lo = 77500, hi = 80300;
    const pts = pr.map((p, i) => `${8 + (i * (W - 16)) / 6},${6 + ((hi - p) / (hi - lo)) * 60}`).join(" ");
    const bars = OBS.map((o, i) => { const h = ((o.oi - 50) / 4) * 48; return `<rect x="${(i * (W - 24)) / 6}" y="${56 - h}" width="24" height="${h}" rx="2" fill="var(--up)"/>`; }).join("");
    return `
      <div class="page-head">
        <div><p class="mobile-sample only-mobile">Sample data · Dec 10–11 · UTC</p><h1>Interpretation Lens</h1><p>What the data shows. What it leaves open.</p></div>
        <p class="sample-pill">Sample data · Dec 10–11, 2026 · UTC</p>
      </div>
      <div class="grid-main">
        <div class="stack">
          <section class="card" aria-labelledby="lf-title">
            <h2 id="lf-title">Observed facts</h2>
            <div class="facts">
              <div class="fact"><p class="fact__label">BTC price · USD</p><p class="fact__value">$79,800 → $77,800</p><p class="fact__chg">${change(-2.51, { text: `${MINUS}$2,000 (${MINUS}2.51%)`, spoken: "down $2,000, 2.51 percent" })}</p></div>
              <div class="fact"><p class="fact__label">Open interest · USD</p><p class="fact__value">$52.00B → $54.00B</p><p class="fact__chg">${change(3.85, { text: "+$2.00B (+3.85%)", spoken: "up $2.00 billion, 3.85 percent" })}</p></div>
            </div>
            <p style="margin-top:var(--s4)">Price ended lower while more USD contract value remained open over the same 24-hour sample period.</p>
          </section>
          <section class="card" aria-labelledby="lu-title">
            <h2 id="lu-title">What remains unknown</h2>
            <div class="unknowns">
              <div><h3>Position intent &amp; ownership</h3><p>We cannot identify the traders, their leverage, or whether positions were speculative or used to hedge.</p></div>
              <div><h3>Cause &amp; future direction</h3><p>We cannot explain why price fell or conclude what will happen next from these two metrics alone.</p></div>
            </div>
            <p class="note" style="margin-top:var(--s5)">Several explanations can coexist: hedges, directional exposure or spread trades. OI alone cannot distinguish them; every contract has both a long and a short side.</p>
          </section>
          <section class="card" aria-labelledby="lc-title">
            <h2 id="lc-title">Add more context</h2>
            <p class="muted" style="margin-top:var(--s2)">Questions to investigate before forming a view.</p>
            <div class="ctx-grid">
              ${ctxCard("funding", "Funding rates", "Who pays whom, and over which interval?")}
              ${ctxCard("volume", "Trading volume", "How much traded while open exposure changed?")}
              ${ctxCard("coverage", "Exchange coverage", "Are the venues, periods and units consistent?")}
            </div>
          </section>
          <p class="caption">Interpretation support, not a recommendation to buy, sell or use leverage. Sample data is not evidence about current markets.</p>
        </div>
        <div class="stack">
          <section class="card" aria-labelledby="lcmp-title">
            <h2 id="lcmp-title">The comparison behind the facts</h2>
            <p class="caption" style="margin-top:var(--s2)">Dec 10–11, 2026 · 24 hours · UTC</p>
            <div style="margin-top:var(--s4)" aria-hidden="true">
              <p class="caption" style="display:flex;justify-content:space-between;color:var(--text-primary)"><strong>BTC price · USD</strong><span>79,800 → 77,800</span></p>
              <svg viewBox="0 0 ${W} 72" style="margin-top:var(--s2)"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2"/></svg>
              <p class="caption" style="display:flex;justify-content:space-between;color:var(--text-primary);margin-top:var(--s3)"><strong>Open interest · USD</strong><span>52B → 54B</span></p>
              <svg viewBox="0 0 ${W} 58" style="margin-top:var(--s2)">${bars}</svg>
              <p class="caption" style="display:flex;justify-content:space-between;margin-top:var(--s1)"><span>Dec 10 · 12:00</span><span>Dec 11 · 12:00 UTC</span></p>
            </div>
            <p class="sr-only">Price line falls from $79,800 to $77,800. Open interest bars rise from $52.00B to $54.00B.</p>
            <p class="caption" style="margin-top:var(--s3)">Separate value scales · OI baseline $50B. Review the Explorer for exact values at every date.</p>
            <a class="btn btn--secondary btn--block" style="margin-top:var(--s4)" href="#/explorer" data-key="back-explorer">Back to Explorer</a>
          </section>
          <section class="card" aria-labelledby="ln-title">
            <h2 id="ln-title">Your interpretation</h2>
            <p class="muted" style="margin-top:var(--s2)">Write one observation and one uncertainty. The conclusion stays with you.</p>
            <div class="field" style="margin-top:var(--s4)">
              <label for="note">My observation &amp; open question <span class="muted" style="font-weight:400">(optional)</span></label>
              <textarea class="textarea" id="note" data-key="note" aria-describedby="note-hint note-state" placeholder="I observe…&#10;I still don’t know…">${esc(note)}</textarea>
              <p class="caption" id="note-hint">Notes stay on this device. Leaving this empty doesn’t block anything.</p>
              <p class="caption save-state" id="note-state">${note ? "Saved on this device" : ""}</p>
            </div>
          </section>
        </div>
      </div>`;
  }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  /* ── Stocks ───────────────────────────── */
  function VIEWS_stocks() {
    const S = D.stocks;
    const up = S.filter((s) => s.chg > 0).length;
    const big = S.reduce((a, s) => (Math.abs(s.chg) > Math.abs(a.chg) ? s : a));
    const top = S.reduce((a, s) => (s.cap > a.cap ? s : a));
    const summary = `Summary: ${up} of ${S.length} stocks rose. Biggest move: ${big.sym} ${change(big.chg)}. Largest company: ${top.sym} ${change(top.chg)}.`;
    const capStr = (c) => "$" + c.toFixed(2) + "T";
    const capSpoken = (c) => "$" + c.toFixed(2) + " trillion";
    const isList = state.stockView === "list";
    const tileCls = (i) => (i < 4 ? "is-l" : i < 9 ? "is-m" : "is-xs");
    let body;
    if (!isList) {
      body = `<div class="heat" role="group" aria-label="Stock heatmap, ${S.length} stocks. Arrow keys move between tiles. Use List view for a table." data-heat>
        ${S.map((s, i) => `<button type="button" class="heat__tile ${tileCls(i)} ${s.chg > 0 ? "tile--up" : "tile--down"}" data-action="heat" data-i="${i}" data-key="heat-${i}" tabindex="${i === state.heatFocus ? 0 : -1}"
            ${state.stockSel === i ? 'aria-pressed="true"' : 'aria-pressed="false"'}>
            <span class="heat__sym">${s.sym}<span class="sr-only">,</span></span><span class="heat__chg ${s.chg > 0 ? "up" : "down"}"><span aria-hidden="true">${s.chg > 0 ? "↑" : "↓"}</span><span class="sr-only">${s.chg > 0 ? "up" : "down"}</span> ${pctStr(s.chg)}<span class="sr-only">,</span></span>${i < 7 ? `<span class="heat__meta">${esc(s.name)} · ${capStr(s.cap)}<span class="sr-only"> market cap</span></span>` : `<span class="sr-only">${esc(s.name)} · ${capStr(s.cap)} market cap</span>`}
          </button>`).join("")}
      </div>
      <div class="heat-legend"><p class="caption">↑ up · ↓ down · tile size = market cap · tile area is illustrative</p>
        <p class="caption">Keyboard: Tab into the map, then ← → ↑ ↓ between tiles.</p></div>
      ${state.stockSel != null ? (() => { const s = S[state.stockSel]; return `<p class="note" style="margin-top:var(--s3)"><strong>${s.sym}</strong> · ${esc(s.name)} · $${s.price.toFixed(2)} · ${change(s.chg)} · Market cap ${capStr(s.cap)}</p>`; })() : ""}`;
    } else {
      const ss = state.stockSort;
      const rows = S.slice().sort((a, b) => {
        const k = ss.key; const av = k === "sym" ? a.sym : a[k], bv = k === "sym" ? b.sym : b[k];
        return (ss.dir === "asc" ? 1 : -1) * ((av > bv) - (av < bv));
      });
      const th = (key, label, n) => {
        const on = ss.key === key;
        return `<th scope="col" class="${n ? "n" : ""}" ${on ? `aria-sort="${ss.dir === "desc" ? "descending" : "ascending"}"` : ""}><button class="sortbtn" type="button" data-action="sort-stocks" data-sort="${key}" data-key="ssort-${key}">${label}<span aria-hidden="true">${on ? (ss.dir === "desc" ? "↓" : "↑") : ""}</span></button></th>`;
      };
      body = `<div class="table-wrap"><table>
        <caption class="caption" style="padding:var(--s3) var(--s4)">Caption: US stocks by market cap, sorted ${ss.key === "cap" ? "largest first" : "by " + ({ sym: "company", price: "price", chg: "change" }[ss.key])} · sample data, Dec 11, 2026 close · Same ${S.length} companies and values as the heatmap.</caption>
        <thead><tr><th scope="col" style="width:48px">#</th>${th("sym", "Company")}${th("price", "Price (USD)", true)}${th("chg", "Change (1 day)", true)}${th("cap", "Market cap", true)}</tr></thead>
        <tbody>${rows.map((s, i) => `<tr><td>${i + 1}</td><th scope="row">${s.sym}<span class="asset__name">${esc(s.name)}</span></th><td class="n">$${s.price.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td><td class="n">${change(s.chg)}</td><td class="n">${capStr(s.cap)}</td></tr>`).join("")}</tbody>
      </table></div>`;
    }
    const sel = (id, label, opts) => `<div class="field"><label for="${id}">${label}</label><select class="select" id="${id}" data-key="${id}" ${id === "s-sort" ? 'data-action="stock-sort-select"' : ""}>${opts.map((o) => `<option value="${o[0]}" ${o[2] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></div>`;
    const ss = state.stockSort;
    return `
      <div class="page-head">
        <div><p class="mobile-sample only-mobile">Sample data · Dec 11, 2026 · close</p><h1>US Stock Market Overview</h1><p>Eleven largest US-listed companies, one trading day.</p></div>
        <p class="sample-pill">Sample data · Dec 11, 2026 · close</p>
      </div>
      <section class="card" aria-labelledby="heat-title">
        <div class="snapshot__head"><h2 id="heat-title">${isList ? "Heatmap · list view" : "Heatmap"}</h2>
          <div class="seg" role="group" aria-label="View">
            <button type="button" data-action="stock-view" data-v="heatmap" data-key="sv-heatmap" aria-pressed="${!isList}">Heatmap</button>
            <button type="button" data-action="stock-view" data-v="list" data-key="sv-list" aria-pressed="${isList}">List</button>
          </div></div>
        <div class="filters">
          ${isList
            ? sel("s-sort", "Sort by", [["cap-desc", "Market cap, largest first", ss.key === "cap" && ss.dir === "desc"], ["chg-desc", "Price change, largest gain first", ss.key === "chg" && ss.dir === "desc"], ["chg-asc", "Price change, largest loss first", ss.key === "chg" && ss.dir === "asc"], ["sym-asc", "Company, A to Z", ss.key === "sym" && ss.dir === "asc"]])
            : sel("s-size", "Size by", [["cap", "Market cap", true]])}
          ${sel("s-color", "Color by", [["chg1d", "Price change (1 day)", true]])}
          ${sel("s-group", "Group", [["all", "All sectors", true]])}
        </div>
        <p class="callout"><strong>${summary}</strong></p>
        ${body}
      </section>`;
  }

  const VIEWS = { dashboard: VIEWS_dashboard, explorer: VIEWS_explorer, lens: VIEWS_lens, stocks: VIEWS_stocks };

  /* ── Sheets (native <dialog>: focus is contained, Esc closes) ───────────── */
  let sheetReturn = null;
  function openSheet(html, returnEl) {
    const dlg = $("#sheet");
    $("#sheet-body").innerHTML = html;
    sheetReturn = returnEl || document.activeElement;
    if (!dlg.open) dlg.showModal();
    const first = $("[data-autofocus]", dlg) || $("h2", dlg);
    if (first) { if (!first.hasAttribute("tabindex") && first.tagName === "H2") first.setAttribute("tabindex", "-1"); first.focus(); }
    post({ type: "announce", text: "Dialog: " + ($("h2", dlg) ? $("h2", dlg).textContent : "") });
  }
  function closeSheet() { const dlg = $("#sheet"); if (dlg.open) dlg.close(); }
  $("#sheet").addEventListener("close", () => {
    if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus();
    else { const h = $("#main h1"); if (h) h.focus(); }
  });
  $("#sheet").addEventListener("click", (e) => { if (e.target === e.currentTarget) closeSheet(); });

  function sheetHead(eyebrow, title, closeLabel) {
    return `<div class="sheet__head"><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h2 id="sheet-title">${title}</h2></div>
      <button class="btn btn--quiet" type="button" data-action="close-sheet" aria-label="${closeLabel || "Close"}">Close</button></div>`;
  }

  function mobileNavSheet() {
    const links = [["#/dashboard", "Market overview", "dashboard"], ["#/explorer", "BTC open interest", "explorer"], ["#/lens", "Interpretation Lens", "lens"], ["#/stocks", "Stocks heatmap", "stocks"]];
    openSheet(`${sheetHead("", "Explore CoinGlass", "Close menu")}
      <p class="muted" style="margin-top:var(--s2)">Tap a destination. No hover required.</p>
      <nav class="sheet__body" aria-label="Destinations"><div class="navlist">${links.map((l) => `<a href="${l[0]}" data-action="close-sheet-nav" ${state.route === l[2] ? 'aria-current="page"' : ""}>${l[1]}</a>`).join("")}</div></nav>
      <p class="caption sheet__foot">Controls use at least 44 px touch areas. External keyboard and screen-reader behavior still need real-device testing.</p>`);
  }
  function decoderSheet(id) {
    openSheet(`${sheetHead("Metric Decoder · Sample data · USD", esc(D.decoder[id].title), "Close Metric Decoder")}
      <div class="decoder" style="position:static">${decoderBody(id, "p", "sdec").replace(/<p class="eyebrow eyebrow--accent">Understand the metric<\/p>\s*<p class="decoder__title"[^>]*>[^<]*<\/p>/, "")}</div>
      <div class="sheet__foot"><a class="btn btn--primary btn--block" href="#/explorer" data-action="close-sheet-nav">Explore the same data</a></div>`);
  }
  function contextSheet(id) {
    const c = D.context[id];
    openSheet(`${sheetHead("More context · Sample data", esc(c.title), "Close context")}
      <div class="sheet__body"><p>${esc(c.body)}</p></div>
      <div class="sheet__foot"><button class="btn btn--secondary" type="button" data-action="close-sheet" data-autofocus>Return to interpretation</button>
      <p class="caption" style="margin-top:var(--s3)">Context for interpretation, not a recommendation to trade.</p></div>`);
  }
  function coverageSheet() {
    const b = D.exchanges.slice(1);
    openSheet(`${sheetHead("", "Coverage &amp; period", "Close coverage and period")}
      <p class="muted" style="margin-top:var(--s2)">This prototype uses one illustrative dataset.</p>
      <div class="sheet__body">${filterControls("m-")}
        <p class="caption">USD open interest is a value measure, not a contract count. BTC terms divide it by the price at each observation.</p>
        <button class="textlink" type="button" data-action="breakdown" aria-expanded="${state.breakdownOpen}" aria-controls="breakdown">View exchange breakdown</button>
        <div id="breakdown" ${state.breakdownOpen ? "" : "hidden"}><div class="table-wrap" style="margin-top:0"><table><caption class="sr-only">Final observation by exchange, USD</caption>
          <thead><tr><th scope="col">Exchange</th><th scope="col" class="n">OI · Dec 11, 12:00</th></tr></thead>
          <tbody>${b.map((e) => `<tr><th scope="row">${e.name}</th><td class="n">$${(e.share * 54).toFixed(2)}B</td></tr>`).join("")}<tr><th scope="row">Total</th><td class="n">$54.00B</td></tr></tbody></table></div></div>
      </div>
      <div class="sheet__foot"><button class="btn btn--primary btn--block" type="button" data-action="close-sheet">Return to Explorer</button></div>`);
  }

  /* ── Events (delegated) ───────────────────────────── */
  document.addEventListener("click", (e) => {
    const unbuilt = e.target.closest("[data-unbuilt]");
    if (unbuilt) {
      e.preventDefault();
      toast(`${unbuilt.dataset.unbuilt} isn’t in this prototype. Built screens: Dashboard, BTC open interest, Interpretation Lens, Stocks heatmap.`);
      return;
    }
    const t = e.target.closest("[data-action]");
    if (!t) return;
    const a = t.dataset.action;
    if (t.dataset.key) clickedKey = t.dataset.key;
    if (t.getAttribute("aria-disabled") === "true") {
      if (a === "step") setIdx(state.idx + Number(t.dataset.d), "step");
      return;
    }
    switch (a) {
      case "login": toast("Sign-in isn’t part of this prototype."); break;
      case "open-mobile-nav": mobileNavSheet(); break;
      case "close-sheet": closeSheet(); break;
      case "close-sheet-nav": sheetReturn = null; closeSheet(); break;
      case "explain": {
        const id = t.dataset.metric;
        if (isPhone()) { decoderSheet(id); break; }
        const same = state.decoderOpen && state.decoder === id;
        state.decoder = id; state.decoderOpen = true;
        render();
        const dec = $("#decoder");
        if (dec) { dec.focus(); if (!same) announce(`Metric Decoder: ${D.decoder[id].title}`); }
        break;
      }
      case "explain-sheet": decoderSheet(t.dataset.metric); break;
      case "close-decoder": {
        const back = state.decoder;
        state.decoderOpen = false; render();
        const b = $(`[data-key="explain-${back}"]`); if (b) b.focus();
        announce("Metric Decoder closed");
        break;
      }
      case "snapshot": state.snapshot = t.dataset.v; render(); break;
      case "sort-assets": {
        const k = t.dataset.sort;
        state.assetSort = state.assetSort.key === k ? { key: k, dir: state.assetSort.dir === "desc" ? "asc" : "desc" } : { key: k, dir: "desc" };
        render();
        announce(`Sorted by ${t.textContent.trim().replace(/[↑↓]/g, "")}, ${state.assetSort.dir === "desc" ? "descending" : "ascending"}`);
        break;
      }
      case "star": {
        const s = t.dataset.sym;
        const on = !state.stars.has(s);
        on ? state.stars.add(s) : state.stars.delete(s);
        render();
        toast(on ? `${s} added to your watchlist` : `${s} removed from your watchlist`);
        break;
      }
      case "tab": setView(t.dataset.v, true); break;
      case "pct": state.pct = !state.pct; render(); announce(state.pct ? "Percent comparison on. Both series start at 0%." : "Percent comparison off. Showing values."); break;
      case "pick": setIdx(Number(t.dataset.i), "pick"); break;
      case "step": setIdx(state.idx + Number(t.dataset.d), "step"); break;
      case "coverage-sheet": coverageSheet(); break;
      case "breakdown": {
        state.breakdownOpen = !state.breakdownOpen;
        t.setAttribute("aria-expanded", state.breakdownOpen);
        $("#breakdown").hidden = !state.breakdownOpen;
        break;
      }
      case "context": contextSheet(t.dataset.ctx); break;
      case "stock-view": state.stockView = t.dataset.v; render(); break;
      case "sort-stocks": {
        const k = t.dataset.sort;
        state.stockSort = state.stockSort.key === k ? { key: k, dir: state.stockSort.dir === "desc" ? "asc" : "desc" } : { key: k, dir: k === "sym" ? "asc" : "desc" };
        render();
        announce(`Sorted by ${t.textContent.trim().replace(/[↑↓]/g, "")}, ${state.stockSort.dir === "desc" ? "descending" : "ascending"}`);
        break;
      }
      case "heat": {
        const i = Number(t.dataset.i);
        state.heatFocus = i; state.stockSel = state.stockSel === i ? null : i;
        render();
        if (state.stockSel != null) {
          const s = D.stocks[i];
          announce(`${s.sym} details: price $${s.price.toFixed(2)}, ${s.chg > 0 ? "up" : "down"} ${Math.abs(s.chg).toFixed(2)} percent, market cap $${s.cap.toFixed(2)} trillion.`);
        } else announce("Details closed");
        break;
      }
    }
  });

  function setView(v, announceIt) {
    state.view = v;
    render();
    const tab = $(`#tab-${v}`); if (tab) tab.focus();
    if (announceIt) announce(`${v[0].toUpperCase() + v.slice(1)} view. Observation ${state.idx + 1} of ${OBS.length} selected.`);
  }

  document.addEventListener("change", (e) => {
    const t = e.target;
    const a = t.dataset.action;
    if (a === "exchange") { state.exchange = t.value; rerenderKeepSheet(); announce(`Exchange coverage: ${D.exchanges.find((x) => x.id === t.value).name}`); }
    if (a === "currency") { state.currency = t.value; rerenderKeepSheet(); announce(`Open interest shown in ${t.value === "USD" ? "US dollars" : "bitcoin"}`); }
    if (a === "stock-sort-select") {
      const [k, d] = t.value.split("-"); state.stockSort = { key: k, dir: d }; render();
    }
  });
  function rerenderKeepSheet() {
    const dlg = $("#sheet");
    if (dlg.open) {
      // Re-render the page behind the dialog without moving focus out of it.
      $("#main").innerHTML = VIEWS[state.route]();
      afterRender();
    } else render();
  }

  document.addEventListener("input", (e) => {
    if (e.target.id === "dx-range") setIdx(Number(e.target.value) - 1, "range");
    if (e.target.id === "note") {
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        const ok = safeSet("cg-note", e.target.value);
        const s = $("#note-state"); if (s) s.textContent = ok ? (e.target.value ? "Saved on this device" : "Note cleared") : "Couldn’t save. Your browser is blocking local storage; copy your note before leaving.";
      }, 400);
    }
  });
  let noteTimer;

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    // Tabs: ← → Home End (automatic activation)
    if (t.getAttribute && t.getAttribute("role") === "tab") {
      const order = ["chart", "table", "summary"];
      let i = order.indexOf(t.dataset.v);
      if (e.key === "ArrowRight") i = (i + 1) % 3; else if (e.key === "ArrowLeft") i = (i + 2) % 3;
      else if (e.key === "Home") i = 0; else if (e.key === "End") i = 2; else return;
      e.preventDefault(); setView(order[i], true);
    }
    // Heatmap: roving focus with arrows
    if (t.dataset && t.dataset.action === "heat") {
      const n = D.stocks.length;
      let i = Number(t.dataset.i);
      if (e.key === "ArrowRight") i = Math.min(n - 1, i + 1);
      else if (e.key === "ArrowLeft") i = Math.max(0, i - 1);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") i = heatNeighbor(i, e.key === "ArrowDown" ? 1 : -1);
      else if (e.key === "Home") i = 0; else if (e.key === "End") i = n - 1; else return;
      e.preventDefault();
      $$(".heat__tile").forEach((b) => b.setAttribute("tabindex", "-1"));
      state.heatFocus = i;
      const nb = $(`[data-key="heat-${i}"]`); nb.setAttribute("tabindex", "0"); nb.focus();
    }
  });

  /* Nearest tile in the row above or below, measured from the layout (tiles differ in size). */
  function heatNeighbor(i, dir) {
    const tiles = $$(".heat__tile");
    const r = tiles[i].getBoundingClientRect();
    const cx = r.left + r.width / 2;
    let best = i, bestRow = Infinity, bestDx = Infinity;
    tiles.forEach((t, j) => {
      const q = t.getBoundingClientRect();
      const rowGap = dir > 0 ? q.top - r.bottom : r.top - q.bottom;
      if (rowGap < -1) return; // same row or wrong direction
      const dx = Math.abs(q.left + q.width / 2 - cx);
      if (rowGap < bestRow - 1 || (Math.abs(rowGap - bestRow) <= 1 && dx < bestDx)) { best = j; bestRow = rowGap; bestDx = dx; }
    });
    return best;
  }

  /* Chart labels: keep rendered text at 12 px or more however far the SVG scales down. */
  function fitChartText() {
    $$(".chart svg").forEach((svg) => {
      const w = svg.getBoundingClientRect().width;
      if (!w) return;
      const k = w / svg.viewBox.baseVal.width;
      svg.style.setProperty("--chart-fs", (12.5 / k).toFixed(2) + "px");
    });
  }
  new MutationObserver(fitChartText).observe($("#main"), { childList: true, subtree: true });
  window.addEventListener("resize", fitChartText);

  /* Harness → app commands */
  window.addEventListener("message", (e) => {
    const m = e.data;
    if (!m || !m.cgHarness) return;
    if (m.type === "go") { if (location.hash !== m.hash) location.hash = m.hash; else { parseHash(); render(true); } }
    if (m.type === "ping") post({ type: "route", route: state.route, view: state.view, idx: state.idx, stockView: state.stockView });
  });

  /* Keyboard trace for the harness: what got focus, and its role + name */
  function roleOf(el) {
    const r = el.getAttribute("role");
    if (r) return r;
    const tag = el.tagName.toLowerCase();
    if (tag === "a") return "link";
    if (tag === "button") return el.hasAttribute("aria-expanded") ? "menu button" : el.hasAttribute("aria-pressed") ? "toggle button" : "button";
    if (tag === "input" && el.type === "range") return "slider";
    if (tag === "select") return "pop-up button";
    if (tag === "textarea") return "text area";
    if (/^h[1-6]$/.test(tag)) return "heading level " + tag[1];
    if (tag === "aside") return "region";
    if (tag === "main") return "main";
    return tag;
  }
  function nameOf(el) {
    const al = el.getAttribute("aria-label");
    if (al) return al;
    const lb = el.getAttribute("aria-labelledby");
    if (lb) return lb.split(" ").map((id) => { const n = document.getElementById(id); return n ? n.textContent.trim() : ""; }).join(" ");
    if (el.id) { const l = document.querySelector(`label[for="${el.id}"]`); if (l) return l.textContent.trim(); }
    return (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!el || el === document.body) return;
    let extra = "";
    if (el.getAttribute("aria-expanded")) extra = el.getAttribute("aria-expanded") === "true" ? "expanded" : "collapsed";
    if (el.getAttribute("aria-selected") === "true") extra = "selected";
    if (el.getAttribute("aria-pressed") === "true") extra = "pressed";
    if (el.getAttribute("aria-checked")) extra = el.getAttribute("aria-checked") === "true" ? "on" : "off";
    if (el.getAttribute("aria-valuetext")) extra = el.getAttribute("aria-valuetext");
    post({ type: "focus", role: roleOf(el), name: nameOf(el), state: extra });
  });

  function afterRender() { /* hook for future per-view wiring */ }

  window.matchMedia("(max-width: 760px)").addEventListener("change", () => { closeSheet(); render(); });

  /* Boot */
  buildNav();
  parseHash();
  render(false);
})();
