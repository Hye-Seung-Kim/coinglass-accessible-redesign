/* Before / After test harness. Drives app.html in an iframe and mirrors its focus + announcements. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const B = "assets/before/";

  const SCREENS = {
    dashboard: {
      name: "Market dashboard",
      hash: "#/dashboard",
      desktop: [
        { src: "dashboard.png", alt: "Current CoinGlass dashboard: a promo banner above summary cards for open interest, liquidation, RSI and altcoin index, then index, gainers, OI change and long/short lists. Price changes are shown in light red and green.", cap: "Dashboard · audit capture, Nov 2026", ev: "Keyboard test context" },
        { src: "menu-hover.png", alt: "Current Market submenu, open only because the mouse is hovering over it.", cap: "Market submenu · opens on hover only", ev: "Manually verified" }
      ],
      phone: [{ src: "m-dashboard.png", alt: "Current mobile dashboard capture.", cap: "Dashboard · mobile browser emulation, Dec 12, 2026", ev: "Layout review" }],
      changes: [
        { barrier: "Menus needed a mouse.", before: "Six submenus open only on hover. Enter, Space and ↓ do nothing. Data and More can’t be focused.", ev: ["manual", "Manually verified"], after: "Each menu is a button with aria-expanded. Enter or Space opens, ↓ moves in, Esc closes and returns focus.", wcag: ["2.1.1", "4.1.2"], tryHash: "#/dashboard", tryLabel: "Tab to Market, press ↓" },
        { barrier: "Focus was invisible.", before: "Links remove the outline on focus.", ev: ["code", "Code-inspected"], after: "A 2 px #0A5FB4 ring with a 2 px white gap on every control (6.35:1).", wcag: ["2.4.7", "1.4.11"], tryHash: "#/dashboard", tryLabel: "Press Tab and watch the ring" },
        { barrier: "Market data was 59 Tabs away.", before: "No skip link. The first market card is the 59th Tab stop.", ev: ["manual", "Manually verified"], after: "“Skip to market data” is the first Tab stop and lands on the main content.", wcag: ["2.4.1"], tryHash: "#/dashboard", tryLabel: "Press Tab once, then Enter" },
        { barrier: "The number came without its meaning.", before: "Definition, change and limits sit in separate places, away from the metric.", ev: ["hypo", "Design opportunity from desk research"], after: "“Explain” opens the Metric Decoder beside the card: what it is, what changed, what it can’t tell you.", wcag: ["COGA 4.4.1"], tryHash: "#/dashboard?decoder=oi", tryLabel: "Open the Decoder" }
      ],
      tasks: [
        { action: "Press Tab once. Activate “Skip to market data”.", hear: "“Skip to market data, link.” Focus moves to the page content." },
        { action: "Tab to Market. Press ↓, move with ↑ ↓, then press Esc.", hear: "“Market, collapsed, menu button.” → “Cryptocurrency, link.” Esc returns to “Market, collapsed.”" },
        { action: "Tab to “Explain” on BTC open interest. Press Enter.", hear: "“Metric Decoder, complementary.” Then: “Open interest, heading level 2. What is it? The USD value of futures contracts that are still open…”" },
        { action: "Activate “Explore BTC open interest”.", hear: "“BTC open interest page.” Focus lands on the “Bitcoin · BTC” heading." }
      ]
    },
    explorer: {
      name: "BTC open interest",
      hash: "#/explorer",
      desktop: [
        { src: "oi-chart.png", alt: "Current Exchange BTC Open Interest chart: price line and OI area overlaid on one canvas, with WAVE icons flagging the exchange comboboxes and a color-only legend.", cap: "OI chart · audit image, findings 5a and 5b", ev: "Code-inspected + WAVE" },
        { src: "oi-table-contrast.png", alt: "Current open interest table where price changes use light red and green text.", cap: "OI table · change colors fail contrast", ev: "Manually verified (WebAIM)" }
      ],
      phone: [{ src: "m-btc-chart.png", alt: "Current mobile BTC open interest page: four summary cards, then a chart that runs past the screen.", cap: "BTC chart · mobile browser emulation, Dec 12, 2026", ev: "Layout review" }],
      changes: [
        { barrier: "Charts had no text alternative.", before: "Two canvases with no label or fallback text. Exact values need a pointer.", ev: ["code", "Code-inspected"], after: "Chart, Table and Summary show the same seven observations. The chart has a text description.", wcag: ["1.1.1", "1.3.1"], tryHash: "#/explorer?view=table", tryLabel: "Open the Table view" },
        { barrier: "Two series shared one plot.", before: "Price line and OI area overlap on two scales. The legend uses color only.", ev: ["wave", "WAVE flag + visual review"], after: "Separate labeled plots (solid line, bars), or % change with solid vs dashed lines.", wcag: ["1.4.1"], tryHash: "#/explorer?view=chart&pct=1", tryLabel: "Turn on % comparison" },
        { barrier: "Filters had no names.", before: "Exchange and period comboboxes flagged for missing labels (5a).", ev: ["wave", "WAVE flag"], after: "Visible labels: Exchange coverage, Time range, Currency.", wcag: ["3.3.2", "4.1.2"], tryHash: "#/explorer?view=chart", tryLabel: "Tab to the filters" },
        { barrier: "Price changes were hard to read.", before: "Red #F23645 is 3.89:1 and green #22AB94 is 2.87:1 on white.", ev: ["manual", "Manually verified (WebAIM)"], after: "Red #C62828 (5.62:1), green #0B7A5C (5.31:1), plus ↑ ↓ and a sign.", wcag: ["1.4.3", "1.4.1"], tryHash: "#/explorer?view=summary", tryLabel: "Read the Summary" }
      ],
      tasks: [
        { action: "Read the “What changed?” line above the chart.", hear: "“What changed? Price decreased while USD open interest increased. This does not establish a future price direction.”" },
        { action: "Tab to the date slider. Press ← and →, then Home and End.", hear: "“2 of 7. Dec 10, 16:00 UTC. BTC price $80,040. Open interest $52.30 billion.”" },
        { action: "Tab to the view tabs. Press → to “Table”.", hear: "“Table, tab, 2 of 3, selected.” The row for the date you picked reads “Selected”." },
        { action: "Change Currency to BTC.", hear: "“Open interest shown in bitcoin.” OI now rises 6.52%: USD value moves with price." }
      ]
    },
    lens: {
      name: "Interpretation Lens",
      hash: "#/lens",
      desktop: [],
      phone: [],
      noBefore: "There’s no direct Before screen. The current site shows the chart without saying what it can’t establish. This step is a new design extension.",
      contextShot: { src: "oi-chart.png", alt: "Current open interest chart, shown for context only.", cap: "Existing chart · context only", ev: "No Before equivalent" },
      changes: [
        { barrier: "A chart doesn’t state its limits.", before: "Nothing separates what was observed from what is being inferred.", ev: ["hypo", "Design opportunity"], after: "Observed facts → What remains unknown → Add more context. Notes are optional.", wcag: ["COGA 4.4.1"], tryHash: "#/lens", tryLabel: "Open the Lens" },
        { barrier: "Extra context lived elsewhere.", before: "Funding, volume and coverage need separate pages and prior knowledge.", ev: ["hypo", "Design hypothesis"], after: "“Read the context” opens a short dialog. Esc returns focus to the same button.", wcag: ["2.4.3", "3.2.1"], tryHash: "#/lens", tryLabel: "Open a context dialog" }
      ],
      tasks: [
        { action: "From BTC open interest, activate “Open Interpretation Lens”.", hear: "“Interpretation Lens page.” Then headings: “Observed facts”, “What remains unknown”, “Add more context”." },
        { action: "Activate “Read the context” under Funding rates. Press Esc.", hear: "“Funding rates: compare the convention, dialog.” Esc returns to “Read the context: Funding rates, button.”" },
        { action: "Type one observation and one open question. Reload the page.", hear: "“Saved on this device.” The note is still there after reload." }
      ]
    },
    stocks: {
      name: "Stocks heatmap",
      hash: "#/stocks",
      desktop: [
        { src: "heatmap-voiceover.png", alt: "VoiceOver on the current stocks heatmap: after the dropdowns, focus jumps to the Stocks tab. No tile is announced.", cap: "Heatmap · VoiceOver reads 0 tiles", ev: "Manually verified (VoiceOver)" },
        { src: "table-voiceover.png", alt: "VoiceOver on the current stock table reads “342.41” with no column name.", cap: "Stock table · values read without column names", ev: "Manually verified + code-inspected" }
      ],
      phone: [{ src: "m-exchange-table.png", alt: "Current mobile exchange table capture.", cap: "Exchange table · mobile browser emulation, Dec 12, 2026", ev: "Layout review" }],
      changes: [
        { barrier: "VoiceOver read 0 tiles.", before: "The heatmap is one <canvas> with no role, label or fallback.", ev: ["manual", "Manually verified (VoiceOver)"], after: "A one-line summary first, labeled tiles you can reach with arrows, and a List view with the same values.", wcag: ["1.1.1", "1.3.1"], tryHash: "#/stocks", tryLabel: "Tab into the heatmap" },
        { barrier: "Controls were named by their value.", before: "Dropdowns read as “Market ca, list box pop up”. The title is a plain <div>.", ev: ["code", "Code-inspected"], after: "Visible labels (Size by, Color by, Group). “Heatmap” is a real h2.", wcag: ["2.4.6", "3.3.2", "4.1.2"], tryHash: "#/stocks", tryLabel: "Tab to the dropdowns" },
        { barrier: "Numbers were read without column names.", before: "Header and rows are two separate tables; the data table has 0 header cells.", ev: ["manual", "Manually verified + code-inspected"], after: "One table with a caption, <th scope>, and aria-sort on the sorted column.", wcag: ["1.3.1"], tryHash: "#/stocks?view=list", tryLabel: "Open the List view" },
        { barrier: "Gain and loss used color only.", before: "Direction is only red or green text.", ev: ["manual", "Manually verified"], after: "Every change has ↑ or ↓ and a sign; screen readers hear “up” or “down”.", wcag: ["1.4.1"], tryHash: "#/stocks?view=list", tryLabel: "Compare the Change column" }
      ],
      tasks: [
        { action: "Tab into the heatmap. Move with ← → ↑ ↓.", hear: "“NVDA, up +2.69%, NVIDIA · $4.50T market cap, toggle button.” The visible text is part of the spoken name." },
        { action: "Activate “List”. Move through a row with VoiceOver table commands.", hear: "“Price (USD), $342.58.” “Change (1 day), down 0.53 percent.”" },
        { action: "Sort by Change (1 day).", hear: "“Sorted by Change (1 day), descending.”" }
      ]
    }
  };

  const h = { screen: "dashboard", mode: "compare", device: "desktop" };
  const frame = $("#app");
  const DESKTOP_W = 1440;

  function readURL() {
    const p = new URLSearchParams(location.search);
    if (SCREENS[p.get("screen")]) h.screen = p.get("screen");
    if (["compare", "before", "after"].includes(p.get("mode"))) h.mode = p.get("mode");
    if (["desktop", "phone"].includes(p.get("device"))) h.device = p.get("device");
    if (window.innerWidth <= 760) h.device = "phone";
  }
  function writeURL() {
    const p = new URLSearchParams({ screen: h.screen, mode: h.mode, device: h.device });
    history.replaceState(null, "", "?" + p.toString());
  }

  function pressed(groupSel, attr, val) {
    $$(groupSel + " button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === val)));
  }

  function shot(s, phone) {
    return `<figure class="shot${phone ? " shot--phone" : ""}">
      <a href="${B + s.src}" target="_blank" rel="noopener"><img src="${B + s.src}" alt="${s.alt}" loading="lazy"><span class="sr-only"> (opens full size in a new tab)</span></a>
      <figcaption><span>${s.cap}</span><span>${s.ev}</span></figcaption></figure>`;
  }

  function renderBefore() {
    const S = SCREENS[h.screen];
    $("#before-name").textContent = S.name + " · current site";
    const list = h.device === "phone" ? S.phone : S.desktop;
    $("#before-meta").textContent = h.device === "phone" ? "Mobile browser emulation · Dec 12, 2026" : "Audit captures · Nov 2026";
    let html = "";
    if (S.noBefore) {
      html = `<p class="empty"><strong>No Before screen</strong>${S.noBefore}</p>` + shot(S.contextShot, false);
    } else if (!list.length) {
      html = `<p class="empty"><strong>No capture for this device</strong>Switch to Web · 1440 to see the audit captures.</p>`;
    } else {
      html = list.map((s) => shot(s, h.device === "phone")).join("");
    }
    $("#before-body").innerHTML = html;
    $(".h-before").dataset.device = h.device;
  }

  function renderChanges() {
    const S = SCREENS[h.screen];
    $("#changes-body").innerHTML = S.changes.map((c, i) => `<tr>
      <th scope="row">${c.barrier}</th>
      <td class="before" data-label="Before">${c.before}<span class="evidence" data-k="${c.ev[0]}">${c.ev[1]}</span></td>
      <td class="after" data-label="After">${c.after}</td>
      <td data-label="WCAG"><span class="wcag">${c.wcag.map((w) => `<span>${w}</span>`).join("")}</span></td>
      <td data-label="Check"><button class="try" type="button" data-try="${i}">Try it: ${c.tryLabel}</button></td>
    </tr>`).join("");
  }

  function doneKey(i) { return `cg-task-${h.screen}-${i}`; }
  function renderTasks() {
    const S = SCREENS[h.screen];
    $("#tasks").innerHTML = S.tasks.map((t, i) => {
      let done = false; try { done = localStorage.getItem(doneKey(i)) === "1"; } catch (e) { /* ignore */ }
      return `<li class="task${done ? " is-done" : ""}">
        <input type="checkbox" id="task-${i}" data-task="${i}" ${done ? "checked" : ""} aria-describedby="task-exp-${i}">
        <div><label for="task-${i}">${t.action}</label>
          <p class="task__expect" id="task-exp-${i}"><b>Screen reader should hear</b>${t.hear}</p></div>
      </li>`;
    }).join("");
    updateProgress(false);
  }
  function updateProgress(speak) {
    const all = $$("#tasks input").length, done = $$("#tasks input:checked").length;
    const p = $("#progress");
    p.setAttribute("aria-live", speak ? "polite" : "off");
    p.textContent = `${done} of ${all} tasks checked on this screen.`;
  }

  /* Size the iframe: desktop renders at 1440 and scales to fit; phone renders at 390 × 844. */
  function fit() {
    const vp = $("#viewport");
    const body = vp.closest(".h-panel__body");
    $(".h-after").dataset.device = h.device;
    if (h.device === "phone") {
      const narrow = window.innerWidth <= 760;
      const w = narrow ? body.clientWidth : 390;
      const hgt = narrow ? Math.max(640, window.innerHeight - 40) : 844;
      const avail = narrow ? 1 : Math.min(1, (window.innerHeight - 160) / 864);
      const sc = Math.max(0.6, avail);
      frame.style.width = w + "px"; frame.style.height = hgt + "px";
      frame.style.transform = sc < 1 ? `scale(${sc})` : "none";
      vp.style.width = w * sc + "px"; vp.style.height = hgt * sc + "px";
      $("#scale-note").textContent = narrow ? "App layout · full width" : `App layout · 390 × 844${sc < 1 ? ` · shown at ${Math.round(sc * 100)}%` : ""}`;
    } else {
      const w = body.clientWidth;
      const sc = Math.min(1, w / DESKTOP_W);
      const visibleH = Math.max(560, Math.min(window.innerHeight - 170, 980));
      frame.style.width = DESKTOP_W + "px";
      frame.style.height = visibleH / sc + "px";
      frame.style.transform = sc < 1 ? `scale(${sc})` : "none";
      vp.style.width = w + "px"; vp.style.height = visibleH + "px";
      $("#scale-note").textContent = `Web layout · 1440 px wide${sc < 1 ? ` · shown at ${Math.round(sc * 100)}%. Use “After only” for full size.` : ""}`;
    }
  }

  function sendGo(hash) {
    try { frame.contentWindow.postMessage({ cgHarness: true, type: "go", hash }, "*"); } catch (e) { frame.src = "app.html" + hash; }
  }

  function apply(opts) {
    opts = opts || {};
    pressed("#ctl-screen", "screen", h.screen);
    pressed("#ctl-mode", "mode", h.mode);
    pressed("#ctl-device", "device", h.device);
    const stage = $("#stage");
    stage.dataset.mode = h.mode; stage.dataset.device = h.device;
    renderBefore(); renderChanges(); renderTasks();
    if (opts.navigate) sendGo(SCREENS[h.screen].hash);
    writeURL();
    requestAnimationFrame(fit);
  }

  /* Controls */
  $("#ctl-screen").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; h.screen = b.dataset.screen; apply({ navigate: true }); });
  $("#ctl-mode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; h.mode = b.dataset.mode; apply(); });
  $("#ctl-device").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; h.device = b.dataset.device; apply(); });
  $("#changes-body").addEventListener("click", (e) => {
    const b = e.target.closest("[data-try]"); if (!b) return;
    const c = SCREENS[h.screen].changes[Number(b.dataset.try)];
    if (h.mode === "before") { h.mode = "compare"; apply(); }
    sendGo(c.tryHash);
    frame.focus();
    $(".h-after").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });
  $("#tasks").addEventListener("change", (e) => {
    const i = e.target.dataset.task; if (i == null) return;
    try { localStorage.setItem(doneKey(i), e.target.checked ? "1" : "0"); } catch (err) { /* ignore */ }
    e.target.closest(".task").classList.toggle("is-done", e.target.checked);
    updateProgress(true);
  });

  /* Trace */
  const trace = $("#trace");
  let traceCount = 0;
  function addTrace(kind, text) {
    if (traceCount === 0) trace.innerHTML = "";
    traceCount++;
    const li = document.createElement("li");
    li.innerHTML = `<span class="k${kind === "Announced" ? " k--say" : ""}">${kind}</span><span></span>`;
    li.lastChild.textContent = text;
    trace.appendChild(li);
    while (trace.children.length > 80) trace.removeChild(trace.firstChild);
    trace.scrollTop = trace.scrollHeight;
  }
  $("#trace-clear").addEventListener("click", () => { traceCount = 0; trace.innerHTML = '<li class="is-empty"><span class="empty-row">Trace cleared. Press Tab inside the prototype.</span></li>'; });

  window.addEventListener("message", (e) => {
    const m = e.data;
    if (!m || !m.cg || e.source !== frame.contentWindow) return;
    if (m.type === "focus") addTrace("Focus", [m.name, m.role, m.state].filter(Boolean).join(", "));
    if (m.type === "announce") addTrace("Announced", m.text);
    if (m.type === "route" && SCREENS[m.route] && m.route !== h.screen) { h.screen = m.route; apply(); }
  });

  window.addEventListener("resize", () => requestAnimationFrame(fit));
  frame.addEventListener("load", () => { fit(); try { frame.contentWindow.postMessage({ cgHarness: true, type: "ping" }, "*"); } catch (e) { /* ignore */ } });

  readURL();
  frame.src = "app.html" + SCREENS[h.screen].hash;
  apply();
})();
