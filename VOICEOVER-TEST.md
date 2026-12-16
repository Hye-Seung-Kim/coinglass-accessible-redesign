# VoiceOver test sheet

Class project · SVA *Designing for Digital Accessibility*, Fall 2026 · Not affiliated with CoinGlass.

**Setup:** Safari, macOS VoiceOver (⌘F5). Open <https://hye-seung-kim.github.io/coinglass-accessible-redesign/app.html>.
Turn on **VoiceOver Utility → Visuals → Caption panel** so the spoken text is visible for screenshots.
VO = Control + Option. Safari: turn on "Press Tab to highlight each item" (Settings → Advanced).

Pre-check (Chrome accessibility tree, 2026-12-16): names and roles below match what the browser exposes.
Result column is for the human VoiceOver run.

| # | Do | Expect to hear | Result |
| --- | --- | --- | --- |
| 1 | Load page, press Tab | "Skip to market data, link" | |
| 2 | Enter | Focus on "Global Asset Data Analytics, heading level 1" | |
| 3 | Tab to Market, press ↓ | "Market, collapsed/expanded, menu button" → "Cryptocurrency, link" | |
| 4 | Esc | Back on "Market", menu closed | |
| 5 | Tab to "Explain" on BTC open interest, Enter | "Metric Decoder, complementary", then heading "Open interest" | |
| 6 | Activate "Explore BTC open interest" | "BTC open interest page", focus on "Bitcoin · BTC, heading level 1" | |
| 7 | VO-→ through the summary | "What changed? Price decreased while USD open interest increased…" | |
| 8 | Tab to date slider, ←, Home, End | **"1 of 7. Dec 10, 12:00 UTC. BTC price $79,800. Open interest $52.00 billion."** — check VO reads this, not just "1" | |
| 9 | Tab to Chart tab, → | "Table, selected, tab, 2 of 3"; hears "Table view. Observation 7 of 7 selected." | |
| 10 | VO-Command-arrows in table | Column header read with each value | |
| 11 | Currency → BTC | "Open interest shown in bitcoin" | |
| 12 | Lens: Rotor (VO-U) → Headings | Interpretation Lens, Observed facts, What remains unknown, Add more context, … | |
| 13 | "Read the context: Funding rates", Enter, then Esc | Dialog "Funding rates: compare the convention"; Esc returns to the button | |
| 14 | Stocks: Tab into heatmap, → ↓ | "NVDA, up +2.69%, NVIDIA · $4.50T market cap, toggle button" | |
| 15 | List, then sort by Change (1 day) | "Price (USD), $342.58" style reading; "Sorted by Change (1 day), descending" | |
| 16 | iPhone: VoiceOver, swipe through Dashboard, open Menu | Bottom nav and Menu sheet reachable; sheet traps focus, Close returns | |
