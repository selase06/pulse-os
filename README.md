# Pulse OS 📊

> Your AI-powered personal portfolio command center — runs on your own hardware, completely private.

![Status](https://img.shields.io/badge/Status-Live-00d4aa?style=flat-square)
![AI](https://img.shields.io/badge/AI-Mistral%207B-7c3aed?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

Pulse OS is a single-file PWA that turns your home server into a personal investment command center. Live stock prices, AI coaching from a local Mistral model, family chat, 401k tracking, and portfolio history — all running on your own hardware with no subscriptions and no data sharing.

---

## Screenshots

### Dashboard
![Dashboard](screenshots/screenshot-dashboard.png)
*Total portfolio value, 401k summary, buying power, AI coach recommendations, dividends, and goals — all on one screen.*

### Positions
![Positions](screenshots/screenshot-positions.png)
*Every position with cost basis, P/L, dividend yield, and AI signal. Supports Fidelity, Schwab, Robinhood, and more.*

### Signals
![Signals](screenshots/screenshot-signals.png)
*AI-scored signals (0-100) ranked by return, concentration, and momentum. Tap any row to ask the AI Coach.*

### Charts
![Charts](screenshots/screenshot-charts.png)
*60-day candlestick chart with moving averages for every position. Switch between Allocation, Returns, Performance, and Sectors views.*

### AI Coach
![AI Coach](screenshots/screenshot-ai-coach.png)
*Mistral 7B streaming responses with full portfolio context. Knows your exact positions, cost basis, and cash available.*

### Investing Playlists
![Playlists](screenshots/screenshot-playlists.png)
*Curated stock collections — Energy+Dividends, Index Core, Magnificent 7, AI Boom, Healthcare Defense. Shows which ones you already own.*

### 401k Tracker
![401k](screenshots/screenshot-401k.png)
*Weekly contribution tracker, vesting schedule, fund allocation, Save Smart auto-increase alerts, and total retirement picture.*

---

## What it does

- **Live prices** — fetches real quotes every 5 minutes via Yahoo Finance (no API key needed)
- **AI Coach** — streams Mistral 7B responses with full portfolio context
- **CSV import** — auto-detects Fidelity, Schwab, Robinhood, TD Ameritrade, E*Trade, Webull, Vanguard, TSP, and more
- **401k tracker** — tracks your employer plan, weekly contributions, vesting schedule, and fund allocation
- **Portfolio history** — saves a snapshot on every CSV import and shows a growth chart over time
- **Price alerts** — notifies you on screen and in Family Chat when a price target is hit
- **Family Chat** — real-time WebSocket chat with @ai, trade proposals, reactions, and morning briefs
- **Tax loss harvesting** — flags positions with unrealized losses before year end
- **Dividend tracker** — projects annual passive income from your holdings
- **Benchmark vs VOO** — compares your return against the S&P 500
- **Rebalancer** — calculates exactly what to buy or sell to hit your target allocation
- **Dark/light mode**, PWA install, mobile-responsive

---

## Requirements

| Component | What it does |
|---|---|
| Any Docker host | Serves the app (ZimaOS, Synology, Raspberry Pi, old PC) |
| [Ollama](https://ollama.com) | Runs the local AI model |
| Mistral 7B | The recommended AI model (~4.4GB) |

> Tested on a Dell OptiPlex 5050 SFF running ZimaOS. Runs on anything with 8GB RAM.

---

## Quick Start

**1 — Pull the AI model:**
```bash
ollama pull mistral:7b
```

**2 — Start the chat + price server:**
```bash
docker run -d --name pulse-chat --restart always -p 8091:8091 \
  -e OLLAMA_HOST=http://YOUR_SERVER_IP:11434 \
  -e OLLAMA_MODEL=mistral:7b \
  -v /your/data/path:/app/data \
  node:18-alpine sh -c "cd /app && node server.js"
```

**3 — Serve the app:**
```bash
docker run -d --name pulse --restart always -p 8090:80 \
  -v /your/data/path:/usr/share/nginx/html:ro \
  nginx:alpine
```

Copy `index.html` to your data path, then open `http://YOUR_SERVER_IP:8090`.

---

## First Run

When you open the app for the first time you'll see the **onboarding screen**:

1. **Import your CSV** — download from your broker's website
2. **Add positions manually** — enter ticker, shares, cost basis
3. **Explore with demo data** — try the app before connecting your real portfolio

---

## Importing your portfolio

| Broker | Where to export |
|---|---|
| **Fidelity** | Accounts & Trade → Positions → Download CSV |
| **Schwab** | Accounts → Positions → Export |
| **Robinhood** | Account → Statements → Export |
| **TD Ameritrade** | My Account → Balances & Positions → Export |
| **TSP** | My Account → Current Investments → Export |
| **Any other broker** | Settings → Add Position Manually |

---

## Remote access

Works with [Tailscale](https://tailscale.com) (free) for secure access from anywhere:

1. Install Tailscale on your server and phone
2. Open Pulse OS → Settings → enter your Tailscale IP in **Tailscale Host**
3. Tap **🌐 Remote** when away from home

---

## Family Chat

- `@ai` — Mistral responds with your portfolio context
- `propose: BUY QQQM $120` — creates a trade proposal with voting
- `$AMZN` — shows current price and P/L inline
- Morning brief posts at 9:30 AM ET weekdays
- Price alerts post to chat when triggered

---

## Project structure

```
index.html              ← The entire app (single file)
server.js               ← WebSocket + price proxy (Node.js)
Dockerfile              ← Builds the chat server container
package.json            ← Node.js dependencies
README.md               ← This file
screenshots/            ← App screenshots
```

---

## Important notes

- **Not financial advice** — Pulse OS is a personal tracking tool.
- **Your data stays on your hardware** — no telemetry, no cloud sync.
- **AI runs locally** — Mistral runs on your server. No data sent to any third party.
- **Verify accuracy** — always cross-check against your actual brokerage.

---

## License

MIT — free to use, modify, and share.

---

Built with ❤️ on a Dell OptiPlex 5050 SFF running ZimaOS.
