# Technical Requirement Document (TRD) — MarketPulse

## 1. Tech Stack
- **Frontend**: React (Vite template), Vanilla CSS, Tailwind CSS (for layout utilities), Framer Motion, Recharts, Lightweight Charts v5 (TradingView).
- **Backend**: FastAPI (Python 3.13), Uvicorn, Pandas, NumPy, yfinance, PyTZ.
- **Database**: Local JSON storage (`backend/app/data/trades.json`) with persistent CRUD handlers.

## 2. Architecture Overview
MarketPulse uses a clean, separation-of-concerns model:
1. **Frontend Client Layer**: Single-page application consuming RESTful API endpoints.
2. **Backend Controller Layer (FastAPI Routers)**: Handles routing, validates input parameters, and coordinates service executions.
3. **Engine/Service Layer**:
   - `options.py`: Computes Black-Scholes Greeks, Put-Call Ratio (PCR), and Max Pain.
   - `volume_profile.py`: Computes price distribution bins and value areas.
   - `amt_signals.py`: Evaluates price levels against volume profiles to generate signals.
   - `next_day.py`: Processes daily contexts and classifies the opening scenarios.
   - `market_data.py`: Direct wrapper to yfinance with a 30-minute memory-cached storage system.

---

## 3. Frontend Requirements
- **Responsive Layout**: Sidebar navigation collapses to a bottom nav bar on mobile devices (screens < 768px).
- **Theme**: Premium dark glassmorphism (translucent dark background cards with `backdrop-filter: blur(16px)` and amber `#F5A623` borders and highlight accents).
- **Chart Performance**: Lightweight Charts must clean up DOM instances on unmount to prevent memory leaks.
- **State Management**: React `useState` and `useCallback` for localized tab-switching state to minimize unnecessary re-renders.

---

## 4. Backend Requirements
- **Concurrency**: Use `asyncio` to run parallel data fetches (e.g., fetching 30-day daily OHLC and 2-day 15-minute intraday data concurrently).
- **Thread Pool Executors**: Run CPU-intensive calculations (such as linspace matrix distribution in volume profiles or loops in Black-Scholes chains) outside the main event loop via `asyncio.get_event_loop().run_in_executor(None, ...)` to keep the server responsive.
- **Robust Cache**: Quotes and sector heatmaps must expire every 30 minutes. If yfinance returns an empty set, fallback to the last valid cache entries or safe default objects rather than crashing.

---

## 5. Database & Schema Requirements
- All trade log items are stored in `backend/app/data/trades.json`.
- The schema is enforced using Pydantic:
  - `date`: YYYY-MM-DD string
  - `instrument`: Name string (e.g. "NIFTY 24500 CE")
  - `entry`: float
  - `stop`: float
  - `target`: float
  - `result`: "Win" | "Loss" | "Open"
  - `notes`: Optional string
- Atomic writes: Writing to `trades.json` must overwrite the file completely to avoid corrupted JSON fragments.

---

## 6. API Requirements & Mappings

The backend exposes the following REST API endpoints:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **GET** | `/api/market/market-state` | Checks current Indian Standard Time (IST) and return status ("Open" | "Pre-Market" | "Closed"). |
| **GET** | `/api/market/gainers-losers` | Retrieves top gainers and losers from the Nifty 50 constituents. |
| **GET** | `/api/market/sectors` | Computes momentum scores for the 11 key NSE sectors. |
| **GET** | `/api/charts/{symbol}/{timeframe}` | Fetches historical candlestick series for chart visualization. |
| **GET** | `/api/charts/volume-profile/{symbol}` | Computes POC, VAH, and VAL of a given symbol. |
| **GET** | `/api/signals/all` | Scans and computes AMT signals for all key index/stocks. |
| **GET** | `/api/options/chain/{symbol}` | Renders simulated option chain with delta, gamma, theta, vega, PCR, and Max Pain. |
| **POST** | `/api/options/payoff` | Accepts option legs and returns the P&L coordinates for the SVG builder. |
| **GET** | `/api/next-day/instruments` | Lists all supported tickers for next-day scenario timeline plans. |
| **GET** | `/api/next-day/{symbol}` | Generates the next-day intraday scenario, zones, and session timeline. |
| **GET** | `/api/trades/` | Returns list of logged trades. |
| **POST** | `/api/trades/` | Creates a new trade record. |
| **PUT** | `/api/trades/{id}` | Updates a trade entry. |
| **DELETE** | `/api/trades/{id}` | Deletes a trade entry. |

---

## 7. Security Requirements
- **Sanitize Input**:
  - The frontend must strip HTML and validate inputs using standard regex.
  - The backend router must enforce strict Pydantic schemas. Symbols must be filtered against a list of safe/supported characters to prevent command injection or directory traversal.
- **API Defense & Limits**:
  - Implement basic rate limiting (maximum 60 requests per minute) on sensitive endpoints like `/api/trades/` or next-day calculations to protect the backend from denial-of-service attempts.
  - Fix and standardize error messages: return structured JSON errors with custom messages rather than full tracebacks to prevent leaking server directory paths or version info.

---

## 8. Deployment & Environment
- **Dockerization**: Platform is containerized using a multi-stage Docker build to build and serve the application container.
- **Port Mapping**: Docker Compose binds port `8000` to the FastAPI backend and port `5173` to the Vite React dev server.
