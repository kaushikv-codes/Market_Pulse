# Implementation Plan — MarketPulse

## 1. File and Folder Structure
The codebase follows a structured, production-ready directory layout:

```text
d:\ANTI\finance\
├── docs/                      ← Technical documentation (PRD, TRD, design docs)
├── frontend/                  ← React frontend client (Vite-based)
│   ├── src/
│   │   ├── components/        ← Core reusable UI (GlassCard, TermTooltip, Navbar)
│   │   ├── hooks/             ← useMarketState (dynamic clock and open/closed checks)
│   │   ├── pages/             ← Primary module screens (LiveFeed, Charts, OptionTrading, StrategyHub)
│   │   ├── services/          ← api.js (Axios client mappings)
│   │   ├── App.jsx            ← Route routing mapping
│   │   └── index.css          ← Core styling system (gradients, animations)
│   └── package.json
└── backend/                   ← FastAPI Python backend
    ├── app/
    │   ├── routers/           ← Controllers (market, charts, options, next_day, trades)
    │   ├── services/          ← Engines (options, volume_profile, next_day, amt_signals)
    │   ├── models/            ← Pydantic validation (schemas.py)
    │   └── data/              ← JSON database (trades.json)
    ├── requirements.txt
    └── Dockerfile
```

---

## 2. Build Milestones

| Milestone | Objective | Files Created/Modified |
| :--- | :--- | :--- |
| **Milestone 1** | Project scaffold & routing setup | `main.py`, `App.jsx`, `api.js` |
| **Milestone 2** | Live Feed & Sector Momentum Heatmap | `routers/market.py`, `LiveFeed.jsx` |
| **Milestone 3** | TradingView Candlestick Charts & TPO Volume Profile | `services/volume_profile.py`, `Charts.jsx` |
| **Milestone 4** | F&O Option Chain Greeks & SVG Payoff curves | `services/options.py`, `OptionTrading.jsx` |
| **Milestone 5** | Strategy Hub & Persistent Trade Log CRUD | `routers/trades.py`, `StrategyHub.jsx` |
| **Milestone 6** | Tomorrow's Plan (Next-Day Predictions) & Verification | `services/next_day.py`, `NextDayPrediction.jsx` |

---

## 3. Resume & Interview Talking Points
If presenting this project on a resume or in a technical interview, emphasize these advanced implementations:
- **Simulating Real-Time Derivatives**: "Designed a Black-Scholes-Merton math pricing engine on the backend using Python NumPy to calculate option Greeks (Delta, Gamma, Theta, Vega) in real-time, side-stepping expensive subscription fees."
- **Volume Profiling Algorithms**: "Built a custom Time Price Opportunity (TPO) bucket distribution algorithm that computes the Point of Control (POC) and Value Areas (VAH/VAL) from raw intraday historical arrays, providing institutional-grade volume profiling."
- **Low-Latency Rendering**: "Replaced heavy external charting dependencies for payoff calculations by rendering custom dynamic P&L curves as responsive SVG paths in React."
- **Safety Gate Fallback Logic**: "Implemented a safety-first model inside the next-day prediction timeline. When confidence scores drop below 45% (computed via VIX and trend regressions), the app triggers a safety state blocking advice and displaying a capital-protection alert."

---

## 4. Freelance & Business Potential
This platform serves as a great boilerplate or product MVP for:
- **Private Trading Journals**: Can be white-labeled for professional traders who need an isolated, self-hosted journal that calculates R:R ratios and tracks metrics.
- **Financial Content Sites**: Next-Day prediction accordions and timeline generators are highly interactive and can drive engagement for stock research portals.
- **F&O Sandbox Learning**: The Black-Scholes Greeks chain and SVG Payoff curve builder is ideal for education portals explaining options trading.
