from fastapi import APIRouter, HTTPException
from app.services.amt_signals import generate_signal, generate_all_signals

router = APIRouter()

DEFAULT_SYMBOLS = [
    "^NSEI",           # Nifty 50
    "^NSEBANK",        # Bank Nifty
    "RELIANCE.NS",
    "TCS.NS",
    "HDFCBANK.NS",
    "INFY.NS",
    "ICICIBANK.NS",
    "WIPRO.NS",
    "BHARTIARTL.NS",
    "AXISBANK.NS",
]


@router.get("/all")
async def all_signals():
    """AMT rule-based 5-day directional signals for all default instruments."""
    try:
        signals = await generate_all_signals(DEFAULT_SYMBOLS)
        return {"signals": signals, "count": len(signals)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol:path}")
async def single_signal(symbol: str):
    """AMT rule-based signal for a single instrument."""
    try:
        signal = await generate_signal(symbol)
        return signal
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
