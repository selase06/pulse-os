# Pulse OS 📊

> Your AI-powered personal portfolio command center — runs on your own hardware, completely private.

![Dashboard](https://img.shields.io/badge/Status-Live-00d4aa?style=flat-square)
![AI](https://img.shields.io/badge/AI-Mistral%207B-7c3aed?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

Pulse OS is a single-file PWA that turns your home server into a personal investment command center. Live stock prices, AI coaching from a local Mistral model, family chat, 401k tracking, and portfolio history — all running on your own hardware with no subscriptions and no data sharing.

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

Copy `pulse-demo.html` to your data path as `index.html`, then open `http://YOUR_SERVER_IP:8090`.

---

## First Run

When you open the app for the first time you'll see the **onboarding screen**:

1. **Import your CSV** — download from your broker's website
2. **Add positions manually** — enter ticker, shares, cost basis
3. **Explore with demo data** — try the app before connecting your real portfolio

The demo data uses fictional positions (AAPL, MSFT, VOO, etc.) so you can explore every feature safely.

---

## Importing your portfolio

### Fidelity
Accounts & Trade → Positions → Download CSV

### Schwab
Accounts → Positions → Export

### Robinhood
Account → Statements & History → Account Statements → Export

### TD Ameritrade
My Account → Balances & Positions → Export

### TSP (Federal employees)
My Account → Current Investments → Export  
Or use **Settings → Import TSP Account** to enter fund balances manually.

### Any other broker
Use **Settings → Add Position Manually** — enter ticker, shares, price, and cost basis for each position.

---

## Settings

| Setting | Description |
|---|---|
| **Home (Local)** | Use when on your home network |
| **Remote (Tailscale)** | Enter your Tailscale IP to access from anywhere |
| **Ollama Host** | Default: `http://YOUR_IP:11434` |
| **Model** | Switch between mistral:7b, gemma3:4b, llama3.2:3b |
| **Import TSP** | Add federal TSP fund balances manually |

---

## Remote access

Pulse OS works with [Tailscale](https://tailscale.com) (free) for secure remote access:

1. Install Tailscale on your server and phone
2. Open Pulse OS → Settings → enter your Tailscale IP in **Tailscale Host**
3. Tap **🌐 Remote** when away from home — everything switches instantly

---

## Family Chat

The chat server (`pulse-chat-server.js`) runs alongside the app:

- Type `@ai` followed by any question — Mistral responds with portfolio context
- Type `propose: BUY QQQM $120` — creates a trade proposal with voting
- Type `$AMZN` — shows current price and P&L inline
- Morning brief posts automatically at 9:30 AM ET on weekdays
- Price alerts post to chat when triggered

---

## Project structure

```
pulse-demo.html          ← The entire app (single file)
pulse-chat-server.js     ← WebSocket + price proxy server (Node.js)
Dockerfile               ← For building the chat server container
package.json             ← Node.js dependencies
README.md                ← This file
```

---

## Important notes

- **Not financial advice** — Pulse OS is a personal tracking tool. Nothing it displays or Mistral says should be treated as investment advice.
- **Your data stays on your hardware** — no telemetry, no cloud sync, no external APIs except Yahoo Finance for price quotes.
- **AI responses use local models** — Mistral runs on your server. No data is sent to OpenAI, Anthropic, or any third party.
- **Accuracy** — always verify portfolio values against your actual brokerage. Import fresh CSV data regularly.

---

## License

MIT — free to use, modify, and share.

---

Built with ❤️ on a Dell OptiPlex 5050 running ZimaOS.
