from fastapi import APIRouter, HTTPException
from app.services.market_data import get_gainers_losers, get_sector_data, get_quote
from datetime import datetime
import pytz

router = APIRouter()
IST = pytz.timezone("Asia/Kolkata")


@router.get("/gainers-losers")
async def gainers_losers():
    """Top 10 gainers and losers across NSE watchlist."""
    try:
        data = await get_gainers_losers(limit=10)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sectors")
async def sectors():
    """11 NSE sector heatmap data with momentum scores."""
    try:
        data = await get_sector_data()
        return {"sectors": data, "timestamp": datetime.now(IST).isoformat()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/quote/{symbol:path}")
async def stock_quote(symbol: str):
    """Single stock/index quote."""
    try:
        data = await get_quote(symbol)
        if not data:
            raise HTTPException(status_code=404, detail=f"No data for {symbol}")
        return data
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/market-state")
async def market_state():
    """Return current market state: live / pre-market / closed."""
    now = datetime.now(IST)
    hour = now.hour
    minute = now.minute
    total_mins = hour * 60 + minute
    weekday = now.weekday()  # 0=Mon, 6=Sun

    is_weekday = weekday < 5

    if not is_weekday:
        state = "closed"
        label = "Market Closed (Weekend)"
    elif total_mins < 525:   # before 8:45 AM
        state = "closed"
        label = "Market Closed"
    elif total_mins < 555:   # 8:45–9:15 AM
        state = "pre-market"
        label = "Pre-Market (8:45–9:15 AM IST)"
    elif total_mins < 930:   # 9:15–3:30 PM
        state = "live"
        label = "Market Live"
    else:
        state = "closed"
        label = "Market Closed (After Hours)"

    return {
        "state": state,
        "label": label,
        "ist_time": now.strftime("%H:%M:%S IST"),
        "ist_date": now.strftime("%d %b %Y"),
    }
