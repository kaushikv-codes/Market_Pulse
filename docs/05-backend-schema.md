# Backend Schema Document — MarketPulse

## 1. Storage Implementation
To maintain absolute reliability without requiring heavy database installations, the application uses local JSON database persistence:
- **File Path**: `backend/app/data/trades.json`
- **Access Pattern**: File is read into memory on startup and updated atomically (written back fully) on every creation, edit, or deletion to prevent JSON fragmentation.

---

## 2. Pydantic Models (Schemas)

The backend schema definitions are located in `backend/app/models/schemas.py`.

### 2.1 Direction Enum
```python
class Direction(str, Enum):
    BULLISH = "Bullish"
    BEARISH = "Bearish"
    NEUTRAL = "Neutral"
```

### 2.2 Trade (CRUD Model)
Used for keeping record of positions:
```python
class Trade(BaseModel):
    id: str                         # Unique generated string uuid/timestamp
    date: str                       # YYYY-MM-DD format
    instrument: str                 # Ticker or Option Strike (e.g. "NIFTY 24500 CE")
    entry: float                    # Entry price level
    stop: float                     # Stop loss level
    target: float                   # Profit target level
    result: Optional[str] = None    # "Win" | "Loss" | "Open"
    pnl: Optional[float] = None     # Net P&L in INR
    notes: Optional[str] = None     # Optional comments
```

### 2.3 TradeCreate (Request Payload validation)
```python
class TradeCreate(BaseModel):
    date: str
    instrument: str
    entry: float
    stop: float
    target: float
    result: Optional[str] = None
    pnl: Optional[float] = None
    notes: Optional[str] = None
```

### 2.4 AMTSignal Schema
```python
class AMTSignal(BaseModel):
    symbol: str
    direction: Direction
    confidence: int                 # Scale from 0 to 100
    reason: str                     # Plain-English AMT justification
    key_level: float                # Critical level to monitor (e.g., VAH)
    predicted_range_high: float
    predicted_range_low: float
    session_date: str               # YYYY-MM-DD
```

---

## 3. Endpoint Schema Validation & Payloads

### 3.1 POST `/api/trades/`
- **Request Body**: `TradeCreate`
- **Response**: `Trade` (returns created trade with generated `id`).
- **Validation**:
  - `entry`, `stop`, and `target` must be positive floats.
  - `date` must match standard date formats.

### 3.2 PUT `/api/trades/{id}`
- **Parameters**: `id` path parameter.
- **Request Body**: `TradeCreate`
- **Response**: `Trade` (updated).
- **Validation**: Returns 404 if the requested `id` is not found.

### 3.3 POST `/api/options/payoff`
- **Request Body**:
  ```json
  {
    "legs": [
      {
        "type": "CE",
        "action": "BUY",
        "strike": 24500,
        "premium": 120,
        "qty": 75
      }
    ],
    "spot_price": 24450
  }
  ```
- **Response Body**:
  ```json
  {
    "payoff_data": [
      { "spot": 24000, "pnl": -9000 },
      { "spot": 24620, "pnl": 0 },
      { "spot": 25000, "pnl": 28500 }
    ],
    "max_profit": "Unlimited",
    "max_loss": -9000,
    "break_evens": [24620]
  }
  ```
