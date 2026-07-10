from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import market, charts, signals, trades, options, strategy, next_day

app = FastAPI(
    title="Indian Stock Market Intelligence Platform",
    description="Real-time NSE/BSE trading dashboard API — AMT rule-based signals",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(market.router, prefix="/api/market", tags=["Market"])
app.include_router(charts.router, prefix="/api/charts", tags=["Charts"])
app.include_router(signals.router, prefix="/api/signals", tags=["Signals"])
app.include_router(trades.router, prefix="/api/trades", tags=["Trades"])
app.include_router(options.router, prefix="/api/options", tags=["Options"])
app.include_router(strategy.router, prefix="/api/strategy", tags=["Strategy"])
app.include_router(next_day.router, prefix="/api/next-day", tags=["Next Day"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "Indian Stock Market Intelligence Platform"}
