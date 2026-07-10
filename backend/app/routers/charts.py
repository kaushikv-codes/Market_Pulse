from fastapi import APIRouter, HTTPException, Query
from app.services.volume_profile import get_volume_profile_for_symbol
import yfinance as yf
import asyncio
from datetime import datetime
import pytz

router = APIRouter()
IST = pytz.timezone("Asia/Kolkata")

VALID_INTERVALS = {
    "5m": "5m",
    "15m": "15m",
    "1h": "60m",
    "1d": "1d",
}

PERIOD_MAP = {
    "5m": "5d",
    "15m": "10d",
    "60m": "30d",
    "1d": "1y",
}


@router.get("/{symbol:path}/{timeframe}")
async def candle_data(symbol: str, timeframe: str = "15m"):
    """
    OHLCV candlestick data for TradingView Lightweight Charts.
    Timeframe: 5m | 15m | 1h | 1d
    """
    interval = VALID_INTERVALS.get(timeframe, "15m")
    period = PERIOD_MAP.get(interval, "10d")

    try:
        loop = asyncio.get_event_loop()
        ticker = yf.Ticker(symbol)
        df = await loop.run_in_executor(
            None, lambda: ticker.history(period=period, interval=interval)
        )

        if df.empty:
            raise HTTPException(status_code=404, detail=f"No chart data for {symbol}")

        candles = []
        for ts, row in df.iterrows():
            candles.append({
                "time": int(ts.timestamp()),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"]),
            })

        return {
            "symbol": symbol,
            "timeframe": timeframe,
            "candles": candles,
            "timestamp": datetime.now(IST).isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/volume-profile/{symbol:path}")
async def volume_profile(symbol: str, period: str = Query("5d"), interval: str = Query("15m")):
    """Compute and return Volume Profile (POC, VAH, VAL) for a symbol."""
    try:
        profile = await get_volume_profile_for_symbol(symbol, period=period, interval=interval)
        return profile
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
