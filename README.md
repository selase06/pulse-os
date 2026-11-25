# APEX Portfolio Intelligence

> Bloomberg Terminal × Arc Browser × Linear.app — a self-hostable PWA for portfolio tracking, budgeting, and AI-assisted investing.

## Live App

**GitHub Pages:** https://selase06.github.io/pulse-os/

## Features

- **Portfolio Tracker** — real-time price fetch via Yahoo Finance proxy, P&L, sector allocation donut, performance chart
- **Signals Engine** — RSI, MACD, Bollinger Bands, momentum score per position
- **Watchlist** — add tickers, track price + change
- **Budget Module** — income, expenses, savings goals with donut visualization
- **AI Coach** — Ollama-powered local LLM analysis (connect your Ollama endpoint in Settings)
- **Multi-Profile** — isolated localStorage per family member / user
- **PWA** — installable on Android (native prompt) and iOS (Add to Home Screen), splash screen, offline fallback

## Stack

Single-file HTML PWA — no build step, no framework. All CSS/JS/HTML in `index.html`.

- Vanilla JS + inline CSS
- HTML5 Canvas charts (custom engine — no chart library)
- localStorage for persistence
- Yahoo Finance via local proxy (`ouroboros-proxy` on port 8503) for CORS bypass
- Ollama for local LLM (port 11434)

## Self-Hosting

```bash
# Option A: GitHub Pages (this repo)
# Already live at https://selase06.github.io/pulse-os/

# Option B: Local / ZimaOS
# Drop index.html anywhere you serve static files
```

## Settings

Open the Settings panel to configure:
- **Proxy URL** — your ouroboros-proxy address (e.g. `http://10.0.0.150:8503`)
- **Ollama URL** — your local Ollama instance (e.g. `http://10.0.0.150:11434`)
- **Currency** — USD, EUR, GBP, CAD, JPY, CHF, AUD
- **User Profiles** — add/switch profiles for each family member

## License

MIT
