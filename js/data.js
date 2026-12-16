/* Sample data copied from the Figma redesign file. All values are illustrative. */
window.CG_DATA = {
  period: "Dec 10, 12:00 – Dec 11, 12:00 UTC",
  observations: [
    { date: "Dec 10", time: "12:00", price: 79800, oi: 52.0 },
    { date: "Dec 10", time: "16:00", price: 80040, oi: 52.3 },
    { date: "Dec 10", time: "20:00", price: 79200, oi: 52.1 },
    { date: "Dec 11", time: "00:00", price: 79550, oi: 52.8 },
    { date: "Dec 11", time: "04:00", price: 78650, oi: 53.2 },
    { date: "Dec 11", time: "08:00", price: 78150, oi: 53.6 },
    { date: "Dec 11", time: "12:00", price: 77800, oi: 54.0 }
  ],
  // Final-observation breakdown: 17.28 + 14.04 + 12.42 + 10.26 = 54.00
  exchanges: [
    { id: "all", name: "All 4 sample exchanges", share: 1 },
    { id: "binance", name: "Binance", share: 17.28 / 54 },
    { id: "cme", name: "CME", share: 14.04 / 54 },
    { id: "bybit", name: "Bybit", share: 12.42 / 54 },
    { id: "okx", name: "OKX", share: 10.26 / 54 }
  ],
  assets: [
    { sym: "BTC", name: "Bitcoin", price: "$77,800", priceN: 77800, chg: -2.51, vol: "$43.72B", volN: 43.72, oi: "$54.00B", oiN: 54.0 },
    { sym: "ETH", name: "Ethereum", price: "$2,842.60", priceN: 2842.6, chg: -1.84, vol: "$21.36B", volN: 21.36, oi: "$28.42B", oiN: 28.42 },
    { sym: "SOL", name: "Solana", price: "$132.48", priceN: 132.48, chg: 1.32, vol: "$5.84B", volN: 5.84, oi: "$7.16B", oiN: 7.16 },
    { sym: "XRP", name: "XRP", price: "$1.8600", priceN: 1.86, chg: -0.96, vol: "$2.18B", volN: 2.18, oi: "$3.24B", oiN: 3.24 },
    { sym: "DOGE", name: "Dogecoin", price: "$0.1482", priceN: 0.1482, chg: 0.64, vol: "$1.56B", volN: 1.56, oi: "$1.83B", oiN: 1.83 }
  ],
  stocks: [
    { sym: "AAPL", name: "Apple", price: 342.58, chg: -0.53, cap: 4.98 },
    { sym: "NVDA", name: "NVIDIA", price: 186.53, chg: 2.69, cap: 4.50 },
    { sym: "MSFT", name: "Microsoft", price: 531.21, chg: -0.83, cap: 3.94 },
    { sym: "GOOGL", name: "Alphabet", price: 284.96, chg: 0.85, cap: 3.50 },
    { sym: "AMZN", name: "Amazon", price: 259.77, chg: -0.22, cap: 2.78 },
    { sym: "TSM", name: "TSMC", price: 375.31, chg: 6.29, cap: 1.94 },
    { sym: "SPCX", name: "Space Exploration Tech.", price: 134.32, chg: 8.81, cap: 1.82 },
    { sym: "META", name: "Meta Platforms", price: 611.10, chg: 0.93, cap: 1.56 },
    { sym: "TSLA", name: "Tesla", price: 358.31, chg: 4.25, cap: 1.42 },
    { sym: "AVGO", name: "Broadcom", price: 293.15, chg: 0.99, cap: 1.40 },
    { sym: "LLY", name: "Eli Lilly", price: 1372.22, chg: 0.55, cap: 1.22 }
  ],
  decoder: {
    oi: {
      label: "BTC open interest", title: "Open interest",
      what: "The USD value of futures contracts that are still open. Each contract is counted once, although it has both a long and a short side.",
      compare: "$52.00B → $54.00B",
      means: "↑ +$2.00B (+3.85%) over 24 hours. More USD contract value remained open.",
      cant: "It does not predict price direction, identify who is buying, or explain why positions were opened.",
      note: "USD notional value is not deposited money or net capital inflow. Same four sample exchanges · 24 hours."
    },
    price: {
      label: "BTC price", title: "BTC price",
      what: "The illustrative USD price of one bitcoin at a recorded observation.",
      compare: "$79,800 → $77,800",
      means: "↓ −$2,000 (−2.51%) across the same sample period.",
      cant: "Past price movement does not establish a cause or predict the next move.",
      note: "Illustrative data · Dec 10–11, 2026 · No live market feed is connected."
    },
    funding: {
      label: "BTC funding rate", title: "Funding rate",
      what: "A periodic payment exchanged between long and short perpetual futures positions. Its direction and timing depend on the venue.",
      compare: "+0.008%",
      means: "Under the sample convention, longs pay shorts for the funding interval.",
      cant: "A positive funding rate does not predict a price increase or show that most traders are long.",
      note: "Illustrative data · Dec 10–11, 2026 · No live market feed is connected."
    }
  },
  context: {
    funding: {
      title: "Funding rates: compare the convention",
      body: "Funding describes periodic payments between long and short perpetual positions. A positive rate commonly means longs pay shorts; verify each venue’s interval and convention. It does not establish future price direction."
    },
    volume: {
      title: "Volume and outstanding exposure differ",
      body: "Volume measures contracts traded during a period. Open interest measures contracts that remain open at a point in time. Compare matching intervals and venues. The dashboard includes an illustrative 24h BTC volume of $43.72B."
    },
    coverage: {
      title: "Keep periods, venues and units consistent",
      body: "All seven observations use the same four illustrative exchanges: Binance, CME, Bybit and OKX. Values are in USD at four-hour intervals. The final sample breakdown is $17.28B + $14.04B + $12.42B + $10.26B = $54.00B. No live exchange feed is connected."
    }
  },
  menus: [
    { id: "market", label: "Market", groups: [
      { title: "Market", items: ["Cryptocurrency", "Volume Overview", "Heatmap", "Gainers & Losers", "Inflow / Outflow"] },
      { title: "Institutions", items: ["Crypto ETFs", "Bitcoin ETFs", "Ethereum ETFs", "Grayscale", "Bitcoin Treasuries"] },
      { title: "Long / Short", items: ["Long/Short Ratio", "Top Trader Long/Short", "Whale vs Retail Delta", "Net Long vs Net Short"] },
      { title: "Options", items: ["Options", "Max Pain", "Options Open Interest", "Volume By Expiration"] }
    ] },
    { id: "stocks", label: "Stocks", groups: [
      { title: "US stocks", items: ["Stock heatmap", "Stock market overview"] }
    ] },
    { id: "exchanges", label: "Exchanges", groups: [
      { title: "Exchanges", items: ["Exchange rankings", "Exchange balances", "Proof of reserves"] }
    ] },
    { id: "oi", label: "Open Interest", href: "#/explorer" },
    { id: "funding", label: "Funding Rate", groups: [
      { title: "Funding", items: ["Funding rates", "Funding rate arbitrage", "Accumulated funding"] }
    ] },
    { id: "liq", label: "Liquidation", href: null },
    { id: "data", label: "Data", groups: [
      { title: "Data", items: ["On-chain data", "Indicators", "Fear & Greed Index"] }
    ] },
    { id: "super", label: "Supercharts", href: null },
    { id: "watch", label: "Watchlist", href: null },
    { id: "more", label: "More", groups: [
      { title: "More", items: ["API", "Download app", "Help center"] }
    ] }
  ],
  // Menu items that open a built screen in this prototype
  builtRoutes: {
    "Cryptocurrency": "#/dashboard",
    "Heatmap": "#/stocks",
    "Stock heatmap": "#/stocks",
    "Stock market overview": "#/stocks?view=list"
  }
};
