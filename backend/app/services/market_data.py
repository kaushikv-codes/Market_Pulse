"""
Market data service — fetches quotes, gainers/losers, sector data
using Yahoo Finance (yfinance) with 30-minute in-memory caching.
"""

import yfinance as yf
import asyncio
import time
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import pytz

# ─── Cache ─────────────────────────────────────────────────────────────────
_cache: Dict[str, Any] = {}
_CACHE_TTL = 1800  # 30 minutes

IST = pytz.timezone("Asia/Kolkata")

# ─── Instrument mappings ────────────────────────────────────────────────────
DEFAULT_INSTRUMENTS = {
    "NIFTY 50": "^NSEI",
    "BANK NIFTY": "^NSEBANK",
    "RELIANCE": "RELIANCE.NS",
    "TCS": "TCS.NS",
    "HDFC BANK": "HDFCBANK.NS",
    "INFOSYS": "INFY.NS",
    "ICICI BANK": "ICICIBANK.NS",
    "WIPRO": "WIPRO.NS",
    "BHARTI AIRTEL": "BHARTIARTL.NS",
    "AXIS BANK": "AXISBANK.NS",
    "KOTAK BANK": "KOTAKBANK.NS",
    "ITC": "ITC.NS",
}

NSE_GAINERS_LOSERS_WATCHLIST = [
    "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS",
    "WIPRO.NS", "BHARTIARTL.NS", "AXISBANK.NS", "KOTAKBANK.NS", "ITC.NS",
    "HINDUNILVR.NS", "SBIN.NS", "BAJFINANCE.NS", "MARUTI.NS", "TATAMOTORS.NS",
    "SUNPHARMA.NS", "NTPC.NS", "POWERGRID.NS", "ONGC.NS", "NESTLEIND.NS",
]

SECTOR_ETFS = {
    "IT": "^CNXIT",
    "Banking": "^NSEBANK",
    "Auto": "^CNXAUTO",
    "Pharma": "^CNXPHARMA",
    "FMCG": "^CNXFMCG",
    "Metal": "^CNXMETAL",
    "Realty": "^CNXREALTY",
    "Energy": "^CNXENERGY",
    "Infra": "^CNXINFRA",
    "Media": "^CNXMEDIA",
    "PSU Bank": "^CNXPSUBANK",
}


def _cache_get(key: str) -> Optional[Any]:
    entry = _cache.get(key)
    if entry and (time.time() - entry["ts"]) < _CACHE_TTL:
        return entry["data"]
    return None


def _cache_set(key: str, data: Any):
    _cache[key] = {"ts": time.time(), "data": data}


def _safe_float(val, default=0.0) -> float:
    try:
        f = float(val)
        return f if f == f else default  # NaN check
    except (TypeError, ValueError):
        return default


def _safe_int(val, default=0) -> int:
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


async def get_quote(symbol: str) -> Optional[Dict]:
    """Fetch a single stock quote from Yahoo Finance."""
    cached = _cache_get(f"quote_{symbol}")
    if cached:
        return cached

    try:
        loop = asyncio.get_event_loop()
        ticker = await loop.run_in_executor(None, lambda: yf.Ticker(symbol))
        info = await loop.run_in_executor(None, lambda: ticker.fast_info)

        data = {
            "symbol": symbol,
            "name": getattr(info, "exchange", symbol),
            "price": _safe_float(getattr(info, "last_price", None)),
            "prev_close": _safe_float(getattr(info, "previous_close", None)),
            "high": _safe_float(getattr(info, "day_high", None)),
            "low": _safe_float(getattr(info, "day_low", None)),
            "open": _safe_float(getattr(info, "open", None)),
            "volume": _safe_int(getattr(info, "three_month_average_volume", None)),
            "exchange": "NSE",
        }
        price = data["price"]
        prev = data["prev_close"]
        data["change"] = round(price - prev, 2)
        data["change_pct"] = round(((price - prev) / prev * 100) if prev else 0, 2)

        _cache_set(f"quote_{symbol}", data)
        return data
    except Exception as e:
        print(f"[market_data] Error fetching {symbol}: {e}")
        return None


async def get_gainers_losers(limit: int = 10) -> Dict:
    """Return top gainers and losers from the watchlist."""
    cached = _cache_get("gainers_losers")
    if cached:
        return cached

    loop = asyncio.get_event_loop()
    quotes = []

    async def fetch(sym: str):
        q = await get_quote(sym)
        if q:
            quotes.append(q)

    await asyncio.gather(*[fetch(s) for s in NSE_GAINERS_LOSERS_WATCHLIST])

    sorted_by_change = sorted(quotes, key=lambda x: x["change_pct"])
    result = {
        "gainers": sorted(quotes, key=lambda x: -x["change_pct"])[:limit],
        "losers": sorted_by_change[:limit],
        "timestamp": datetime.now(IST).isoformat(),
    }
    _cache_set("gainers_losers", result)
    return result


async def get_sector_data() -> List[Dict]:
    """Fetch sector ETF data and compute momentum scores."""
    cached = _cache_get("sectors")
    if cached:
        return cached

    loop = asyncio.get_event_loop()
    results = []

    for sector_name, symbol in SECTOR_ETFS.items():
        try:
            ticker = await loop.run_in_executor(None, lambda s=symbol: yf.Ticker(s))
            info = await loop.run_in_executor(None, lambda t=ticker: t.fast_info)

            price = _safe_float(getattr(info, "last_price", None))
            prev = _safe_float(getattr(info, "previous_close", None))
            change_pct = round(((price - prev) / prev * 100) if prev else 0, 2)

            # Momentum score: map change_pct [-5, +5] → [0, 100]
            momentum = min(100, max(0, int((change_pct + 5) * 10)))

            # Label based on value area width proxy (momentum extremes)
            if momentum >= 70:
                label = "Likely to Trend"
            elif momentum <= 30:
                label = "Reversal Risk"
            else:
                label = "Balanced"

            results.append({
                "name": sector_name,
                "symbol": symbol,
                "change_pct": change_pct,
                "momentum_score": momentum,
                "label": label,
                "price": price,
            })
        except Exception as e:
            print(f"[market_data] Sector {sector_name} error: {e}")
            results.append({
                "name": sector_name,
                "symbol": symbol,
                "change_pct": 0.0,
                "momentum_score": 50,
                "label": "Balanced",
                "price": 0.0,
            })

    _cache_set("sectors", results)
    return results
