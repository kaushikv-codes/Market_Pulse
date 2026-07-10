# App Flow Document — MarketPulse

## 1. User Journey
The trader uses the app in three main stages:
1. **Pre-Market (8:30 AM – 9:15 AM)**:
   - Opens **Tomorrow's Plan** to see predicted opening scenarios and entry/stop/target zones.
   - Refers to **Risk Rules** to determine maximum position size based on current VIX.
2. **Live Market (9:15 AM – 3:30 PM)**:
   - Watches **Live Feed** to track sector momentum and top stock trends.
   - Inspects the **Candlestick Chart** with **Volume Profile** to spot breakouts at VAH/VAL boundaries.
   - Refers to the **Option Chain** to inspect live Greeks and spot optimal entries.
   - Uses the **Payoff Builder** to verify maximum downside risks before execution.
   - Logs executed trades in the **Trade Log**.
3. **Post-Market (3:30 PM onwards)**:
   - Reviews logged trades in the **Trade Log** and updates results ("Win", "Loss", "Open").

---

## 2. Navigation Flow Chart
The platform utilizes a persistent Sidebar (on desktop) or Bottom Navigation (on mobile) to allow fast tab navigation:

```mermaid
graph TD
    Sidebar[Sidebar Navigation] -->|Click| LiveFeed[Live Feed]
    Sidebar -->|Click| Charts[Charts & Volume Profile]
    Sidebar -->|Click| Predictions[5-Day Predictions]
    Sidebar -->|Click| OptionChain[F&O Option Trading]
    Sidebar -->|Click| Strategy[Strategy & Risk Hub]
    Sidebar -->|Click| Learn[Learn Terms]

    Strategy -->|Sub-tab| FOStrats[F&O Strategies]
    Strategy -->|Sub-tab| StockSetups[Stock Setups]
    Strategy -->|Sub-tab| RiskRules[Risk Rules]
    Strategy -->|Sub-tab| TradeLog[Trade Log]
    Strategy -->|Sub-tab| TomorrowsPlan[Tomorrow's Plan]
```

---

## 3. Main Task Flows

### 3.1 Next-Day Prediction Flow
```mermaid
sequenceDiagram
    participant User
    participant Page as NextDayPrediction.jsx
    participant API as api.js
    participant Server as next_day.py
    participant Data as yfinance / VIX

    User->>Page: Click "Tomorrow's Plan" Tab
    User->>Page: Click "Nifty 50" Selector Button
    Page->>API: getNextDayPrediction('^NSEI')
    API->>Server: GET /api/next-day/%5ENSEI
    Server->>Data: Fetch daily data, intraday profile, and VIX
    Data-->>Server: Return OHLC, TPO, and VIX metrics
    Server->>Server: Run Scenario Rules (opening type, zones, timeline)
    Server-->>API: Return prediction payload
    API-->>Page: Load response state
    alt Confidence < 45%
        Page-->>User: Display safety warning ("No Clear Setup — Stay on Sidelines")
    else Confidence >= 45%
        Page-->>User: Render Composed Chart, Entry/Stop/Target cards, Timeline Accordion
    end
```

### 3.2 Option Leg & Payoff Curve Flow
- User clicks on any Ask or Bid price in the Option Chain table.
- Selected leg is instantly added to the Strategy Payoff state array.
- Payoff Builder page is rendered, displaying:
  - Leg controls (change Buy/Sell, CE/PE, quantity, premium).
  - Theoretical SVG curve mapping P&L at expiry based on selected legs.
- User adjusts parameters and sees the curve recalculate in real-time.
