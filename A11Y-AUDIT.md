# Accessibility re-check — midterm audit findings vs. prototype

Class project · SVA *Designing for Digital Accessibility*, Fall 2026 · Not affiliated with CoinGlass.
Checked 2026-12-16 against WCAG 2.2 Level A and AA.

## How it was checked

| Method | Scope |
| --- | --- |
| **axe-core 4.14** (tags wcag2a/aa, wcag21a/aa, wcag22a/aa, best-practice) | 19 states: 11 desktop (1440 px), 7 phone (390 px), plus the test page. Includes open menus, dialogs, every Explorer view and both Stocks views. |
| **Contrast script** (WCAG luminance formula on computed colors) | Every visible text node in 16 states, including SVG chart text and tinted tiles. Covers the nodes axe marks "needs review". |
| **Focus-indicator script** | Each Tab stop focused in turn, checked for a visible ring (2.4.7). |
| **Reflow script** (320 px) | 8 states, page must not scroll sideways. Data tables may scroll inside their own container (1.4.10 exception). |
| **Text-spacing script** (1.4.12 values) | Checked controls, tiles and cells for clipped text. |
| **Keyboard interaction tests** | 29 scripted checks: menus, tabs, date slider, table selection, dialogs, heatmap arrows, sorting. |

## Midterm findings → status

| # | Midterm finding | WCAG | Now | Evidence |
| --- | --- | --- | --- | --- |
| K1 | Submenus open on mouse hover only | 2.1.1 | **Pass** | Menu buttons open with Enter/Space/↓, ↑↓ move, Home/End jump, Tab/Shift+Tab move between groups as the key guide says, Esc closes and returns focus (scripted test). |
| K2 | Data and More were `<div>`s, not focusable | 2.1.1 · 4.1.2 | **Pass** | 10 of 10 top-menu items focusable. 6 submenu buttons expose `aria-expanded`. |
| K3 | Focus outline removed, focus invisible | 2.4.7 · 1.4.11 | **Pass** | 0 Tab stops without a ring across 8 desktop states. Ring #0A5FB4 is 6.35:1 on white. |
| 7 | No skip link, first market data at Tab 59 | 2.4.1 | **Pass** | Tab 1 is "Skip to market data" and moves focus to `<main>` on all four screens (fixed: it used to send Explorer, Lens and Stocks back to Dashboard). Without it, main content starts at Tab 17. |
| V1 | VoiceOver read 0 heatmap tiles (one unlabeled `<canvas>`) | 1.1.1 · 1.3.1 | **Pass** | Summary line first. 11 tiles are buttons whose name includes their visible text. List view shows the same data as a table. |
| 8 | "Heatmap" title was a `<div>` | 1.3.1 · 2.4.6 | **Pass** | Real `<h2>`. axe heading rules pass. |
| 8 | Dropdowns read as "Market ca, list box pop up" | 3.3.2 · 4.1.2 | **Pass** | Native `<select>` with visible `<label>`s (Size by, Color by, Group, Exchange coverage, Currency). |
| S3 | Values read without column names (header and rows in two tables) | 1.3.1 | **Pass** | One `<table>` with `<caption>` and `<th scope>`. Row headers for dates and assets. `aria-sort` on sorted columns. |
| 2 | Red #F23645 3.89:1, green #22AB94 2.87:1 | 1.4.3 | **Pass** | #C62828 5.62:1, #0B7A5C 5.31:1. 0 of ~1,500 text nodes below AA. |
| 4 | Gain/loss shown by color only | 1.4.1 | **Pass** | ↑ ↓ plus a sign on every change. Screen readers hear "up" / "down". |
| 10 | Empty first header cell (star column) | 1.3.1 | **Pass** | Header has hidden text "Favorite". |
| 10 | Logos read as "NVDA.svg" | 1.1.1 | **Pass** | No image logos. Letter badges are `aria-hidden`; the ticker is text. |
| C1 / 5b | OI chart: two canvases, no label or fallback | 1.1.1 | **Pass** | SVG has `role="img"` with title and description. Chart, Table and Summary show the same 7 observations. |
| 5a | Exchange/period comboboxes flagged by WAVE | 4.1.2 · 3.3.2 | **Pass** | Native selects with labels. Time range is a labeled read-only group. |
| 5b | Legend uses color only | 1.4.1 | **Pass** | Separate labeled plots, or solid vs dashed lines in % view. |
| 10 | Search field had no label | 3.3.2 | **N/A** | No search field in this prototype. |

### Beyond the midterm list

| Criterion | Result |
| --- | --- |
| 1.4.4 Resize text (200%) | Pass. rem-based type, no sideways scroll at 1280 px. |
| 1.4.10 Reflow (320 px) | Pass in all 8 states after two fixes (see below). |
| 1.4.12 Text spacing | Pass. 0 clipped elements. |
| 2.5.3 Label in name | Pass after a fix (see below). |
| 2.5.8 Target size (minimum) | Pass (axe `target-size`). Phone controls are 44 px or more after a fix (sort buttons, stars, view switches, selects and date buttons were 32–40 px). |
| 4.1.3 Status messages | Live region announces date changes, sorting and view changes. |
| 2.3.3 / motion | `prefers-reduced-motion` turns animations off. |

## Fixed during this check

1. **2.5.3 Label in Name (A):** heatmap tiles had an `aria-label` ("up 2.69 percent") that didn't contain the visible "+2.69%". The visible text is now the accessible name, with hidden "up/down" words added.
2. **1.4.10 Reflow (AA):** at 320 px, hidden screen-reader text inside tables escaped the table's scroll container and widened the page. The table container is now the positioning context.
3. **Best practice:** the class-project banner and the test-page controls are now inside landmarks.
4. **2.4.7:** the date slider now shows the focus ring around the whole control, not only on the thumb.
5. **2.4.1 Bypass Blocks (A):** the skip link changed the URL to `#main`, which the router read as "go to Dashboard". It now moves focus to `<main>` on the current screen.
6. **Keyboard menu:** Tab and Shift+Tab move between submenu groups, matching the on-screen key guide. Tab after the last group closes the menu and moves to the next top-level item.
7. **Heatmap arrows:** ↑ ↓ now go to the tile above or below in the actual layout (they used to jump sideways in the bottom row). Opening a tile announces its details.
8. **Phone tables:** the Explorer table uses three columns (Date · Price · OI) and fits 390 px; tapping a date selects it. The asset table no longer hides Volume; it scrolls inside its card with the asset column pinned.
9. **2.5.8 / 2.4.11 on phone:** controls are 44 px or more; `scroll-padding` keeps focused controls clear of the sticky top bar and the fixed bottom nav.
10. **1.4.11:** `--border-control` is now #7A818B (3.93:1 on white, 3.60:1 on #F3F5F8). The old #8A929C was 2.88:1 on the page background.
11. **1.4.10 at 320 px:** the two metric cards on the phone Dashboard were 5 px too wide. They now shrink to fit, and the funding-rate card is shown full width instead of being hidden, so the phone keeps every metric.
12. **Chart text:** axis labels shrank with the SVG (as small as 8.9 px at 800 px wide). They now render at 12.5 px at every width. The chart name now states the finding: "Chart of BTC price and USD open interest, Dec 10–11, 2026, 7 observations every 4 hours. Price fell from $79,800 to $77,800 while open interest rose from $52.00B to $54.00B."

## Still open

- **Real screen-reader test.** The "screen reader should hear" lines are intended output. The browser accessibility tree was checked with real key presses (names, roles, states and live messages match). VoiceOver on macOS and iOS still needs a person to run it: see [VOICEOVER-TEST.md](VOICEOVER-TEST.md). Watch item 8: whether VoiceOver reads the slider's full date text.
- **Automated tools find only part of WCAG.** axe reports no violations, but that doesn't prove conformance.
- **Review item:** axe can't decide whether the ☆ watchlist icon counts as visible text. The button is named "Watchlist: BTC" and the glyph is hidden from assistive tech.
- **Out of scope (same as the deck):** Supercharts drawing tools, the rest of the site's icon-only buttons and headings.
