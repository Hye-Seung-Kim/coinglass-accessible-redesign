# CoinGlass accessible redesign — class project

> **Class project. Not affiliated with CoinGlass.**
> Student redesign concept by Seren Kim for *Designing for Digital Accessibility*,
> SVA MFA Interaction Design, Fall 2026 (final presentation, Dec 2026).
> Not affiliated with, endorsed by, or connected to CoinGlass. All market values are
> illustrative sample data. "Before" images are audit screenshots of the public site,
> used only for accessibility critique.

**Live:** https://hye-seung-kim.github.io/coinglass-accessible-redesign/ (Before / After test page)
· [prototype only](https://hye-seung-kim.github.io/coinglass-accessible-redesign/app.html)

## The project

A midterm audit of CoinGlass found four barriers: menus needed a mouse, charts had no text
alternative, numbers were read without column names, and price changes failed contrast.
The redesign fixes those, then adds three steps for people who have invested before but are
new to futures data: **Metric Decoder** (understand the number) → **Chart Explorer**
(explore the same data as chart, table or summary) → **Interpretation Lens** (separate what
was observed from what stays unknown).

Built from the Figma file "CoinGlass Accessible Redesign — Final" and the 15-slide deck.
No build step. Plain HTML/CSS/JS, so it also runs from `file://`.

## Open it

- `index.html` — **test page**. Before (audit captures) next to After (live prototype), plus the
  findings table, test tasks and a keyboard trace.
- `app.html` — the prototype on its own (use this for real VoiceOver / keyboard testing).

URL options for `index.html`: `?screen=dashboard|explorer|lens|stocks&mode=compare|before|after&device=desktop|phone`
Deep links into the app: `app.html#/explorer?view=table&i=2`, `#/explorer?pct=1`, `#/stocks?view=list`, `#/dashboard?decoder=funding`.

## What's in the prototype

| Screen | Built interactions |
| --- | --- |
| Dashboard + Metric Decoder | Skip link, keyboard menus (Enter/Space, ↑ ↓, Home/End, Esc), Explain for price / OI / funding, closable decoder, Heatmap ↔ List snapshot, sortable asset table, watchlist toggles |
| BTC Open Interest Explorer | Chart / Table / Summary tabs (arrow keys), date slider + Previous/Next with live announcements, selected date kept across views, % comparison switch, exchange coverage + USD/BTC currency |
| Interpretation Lens | Facts → unknowns → context dialogs (native `<dialog>`, Esc returns focus), optional note saved on the device |
| Stocks heatmap | Summary line, arrow-key tiles with full spoken labels, List view table with `aria-sort` |

Phone (≤ 760 px) switches to the app layout: Menu sheet, bottom nav (Dashboard · Explore · Lens),
Decoder and Coverage as full-screen sheets, single-column cards.

## Accessibility check

All midterm audit findings in scope now pass. axe-core reports 0 WCAG 2.2 A/AA violations across 19 states, 0 text nodes fall below AA contrast, and every screen reflows at 320 px. Full results and limits: [A11Y-AUDIT.md](A11Y-AUDIT.md).

## Design system

`css/tokens.css` mirrors the Figma style guide (node 137:3252): text #171A1C / #4A5058, accent #0B6BCB,
up #0B7A5C (5.31:1), down #C62828 (5.62:1), focus ring 2 px white + 3 px #0A5FB4, IBM Plex Sans
type scale (32/20/16/46/28/14/12), 4 px spacing grid, 8/12 px radii. Direction is never color alone.

## Honesty notes

All values are illustrative sample data. Screen-reader text in the test page is intended output,
not a verified result. Single-exchange values apply the final sample share to every observation.
