# MarketPulse ⚡

### **Indian Stock Market Intelligence & Analytics Platform**

MarketPulse is a high-performance, dark-themed stock market intelligence dashboard for the Indian equity and F&O (Futures & Options) markets. Built using **Auction Market Theory (AMT)** rules and **Black-Scholes-Merton** derivative pricing models, it delivers real-time options analytics, volume profiles, and next-day scenario planning without high-cost commercial feed subscriptions.

---

## 🚀 Key Modules & Features

### 1. Tomorrow's Plan (Next-Day Intraday Predictions)
- **7 Opening Scenarios**: Classifies the market open at 9:15 AM into logical structures (e.g. *Gap Up Open Drive*, *Open Above Value*, *Open at POC*) to predict expected intraday directions.
- **Visual Intraday Path**: Composed chart showing the predicted scenario path and range bands throughout the session (9:15 AM to 3:30 PM).
- **Safety Gate**: Locks trading analysis and shows a `Stay on Sidelines` warning when prediction confidence drops below 45% to protect capital.
- **Session Timelines**: Step-by-step notes explaining behavioral targets for key windows (Initial Balance, Power Hour, etc.).

### 2. Live Option Chain & Greeks Simulator
- **Real-Time Greeks**: Instant calculation of Delta, Gamma, Theta, and Vega using live spot prices and India VIX.
- **In-The-Money (ITM) Shading**: Visual highlighting of ITM call and put strikes for clear contract scoping.
- **Sentiment Indicators**: Real-time Put-Call Ratio (PCR) and calculated Max Pain strikes to spot reversal points.

### 3. Interactive Options Payoff Builder
- **SVG-Rendered Curves**: Dynamic P&L payoff builder at expiry rendered using responsive, math-driven SVG paths.
- **Multi-Leg Sandboxing**: Add/edit legs, toggle buy/sell, modify strike prices, and customize premiums to verify strategy margins and max risks.

### 4. Interactive Charts & TPO Volume Profile
- **TradingView Candlestick Integration**: Embeds Lightweight Charts v5 for liquid NSE index and stock tickers.
- **Volume Profile overlay**: Computes and maps the Point of Control (POC), Value Area High (VAH), and Value Area Low (VAL) to track where institutions transact volume.

### 5. Live Feed, Heatmaps & Sector Intelligence
- **NSE Sector Heatmap**: Renders momentum scores across 11 key sectors.
- **Top Movers**: Lists Nifty 50 gainers and losers.
- **IST Clocks & Market States**: Displays the exact market state (Live/Pre-Market/Closed) calibrated to Indian Standard Time (IST).

---

## 🛠️ Technical Stack
- **Frontend**: React (Vite-based), Vanilla CSS (premium glassmorphism rules), Tailwind CSS, Framer Motion, Recharts, Lightweight Charts v5.
- **Backend**: FastAPI (Python), Uvicorn, Pandas, NumPy, yfinance.
- **Database**: Local JSON storage (`backend/app/data/trades.json`) with persistent CRUD.

---

## 📦 Directory Structure

```text
d:\ANTI\finance\
├── docs/                      ← Project requirements, designs, schemas, and plans
├── frontend/                  ← React frontend client
│   ├── src/
│   │   ├── components/        ← Core layout elements (Navbar, GlassCard, Tooltips)
│   │   ├── pages/             ← 7 modular screens (LiveFeed, Charts, Options, Strategy)
│   │   └── services/api.js    ← API client mapping
│   └── package.json
└── backend/                   ← FastAPI backend server
    ├── app/
    │   ├── routers/           ← Controllers (market, options, next_day, trades)
    │   ├── services/          ← Logic engines (options, next_day, volume_profile)
    │   └── models/schemas.py  ← Pydantic schemas
    └── requirements.txt
```

---

## 🚦 Getting Started

### Prerequisites
- Python 3.12+
- Node.js 18+

### Setup and Running Locally

#### 1. Backend Server
```powershell
cd backend
python -m venv venv
# On Windows
venv\Scripts\activate
# On Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
The backend API will be live on `http://localhost:8000`. You can view the API documentation at `http://localhost:8000/docs`.

#### 2. Frontend Client
```powershell
cd frontend
npm install
npm run dev
```
The client will be live on `http://localhost:5173`.

---

## 📚 Project Documentation
For a deep dive into the design and math systems behind the platform, check out the documentation files inside the [docs/](file:///d:/ANTI/finance/docs/) directory:
* **[01-prd.md](file:///d:/ANTI/finance/docs/01-prd.md) (Product Requirement Document)**: Target users, core features, MVP boundaries, and goals.
* **[02-trd.md](file:///d:/ANTI/finance/docs/02-trd.md) (Technical Requirement Document)**: Endpoint definitions, tech choices, performance limits, and security protocols.
* **[03-ui-ux-design.md](file:///d:/ANTI/finance/docs/03-ui-ux-design.md) (UI/UX Design)**: Contrast ratios, theme colors, components, responsive rules, and visual style guides.
* **[04-app-flow.md](file:///d:/ANTI/finance/docs/04-app-flow.md) (App Flow)**: Sequence flow diagram mappings for next-day predictions and option payoff builds.
* **[05-backend-schema.md](file:///d:/ANTI/finance/docs/05-backend-schema.md) (Backend Schema)**: Persistent JSON storage definitions, database rules, and Pydantic models.
* **[06-implementation-plan.md](file:///d:/ANTI/finance/docs/06-implementation-plan.md) (Implementation Plan)**: Architectural timelines, build order checklists, and resume/portfolio talking points.

---

> ⚠️ **Disclaimer**: MarketPulse is an educational stock market analytics and visualization tool. Content is derived from rule-based calculations and does not constitute financial advice. Trading futures, options, and equities carries substantial capital risk.
