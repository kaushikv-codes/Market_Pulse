"""
AMT (Auction Market Theory) Rule-Based Signal Engine.

All signals are derived from:
1. Volume Profile structure (POC, VAH, VAL)
2. Price acceptance/rejection vs. VAH/VAL
3. 20-day VWAP position
4. Sector momentum

NO machine learning. Every signal cites its AMT reason in plain English.
"""

import yfinance as yf
import pandas as pd
import numpy as np
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List
import pytz

from app.services.volume_profile import compute_volume_profile

IST = pytz.timezone("Asia/Kolkata")

# Tolerance band: price within 0.3% of a level = "at" that level
TOLERANCE_PCT = 0.003


def _safe_float(val, default=0.0) -> float:
    try:
        f = float(val)
        return f if f == f else default
    except (TypeError, ValueError):
        return default


def _pct_diff(a: float, b: float) -> float:
    if b == 0:
        return 0.0
    return (a - b) / b


def compute_vwap(df: pd.DataFrame, window: int = 20) -> float:
    """Compute 20-day VWAP: sum(price * volume) / sum(volume)."""
    if df.empty or len(df) < 2:
        return 0.0
    recent = df.tail(window)
    typical = (recent["High"] + recent["Low"] + recent["Close"]) / 3
    vol = recent["Volume"]
    total_vol = vol.sum()
    if total_vol == 0:
        return 0.0
    return float((typical * vol).sum() / total_vol)


def detect_price_action(price: float, poc: float, vah: float, val: float) -> Dict:
    """
    Classify current price relative to Value Area.
    Returns action signal and plain-English AMT reason.
    """
    at_vah = abs(_pct_diff(price, vah)) <= TOLERANCE_PCT
    at_val = abs(_pct_diff(price, val)) <= TOLERANCE_PCT
    at_poc = abs(_pct_diff(price, poc)) <= TOLERANCE_PCT

    above_vah = price > vah * (1 + TOLERANCE_PCT)
    below_val = price < val * (1 - TOLERANCE_PCT)
    in_value = val <= price <= vah

    if above_vah:
        return {
            "direction": "Bullish",
            "confidence": 72,
            "reason": f"Price broke above the Value Area High (VAH) at ₹{vah:,.0f} — auction accepted higher prices, favouring continuation toward the next resistance.",
            "key_level": vah,
        }
    elif below_val:
        return {
            "direction": "Bearish",
            "confidence": 72,
            "reason": f"Price broke below the Value Area Low (VAL) at ₹{val:,.0f} — auction rejected lower value, indicating selling pressure dominates.",
            "key_level": val,
        }
    elif at_vah:
        return {
            "direction": "Bearish",
            "confidence": 65,
            "reason": f"Price is testing the Value Area High (VAH) at ₹{vah:,.0f}. If rejected here, price is likely to return toward the POC at ₹{poc:,.0f} — a classic Value Area Return trade.",
            "key_level": vah,
        }
    elif at_val:
        return {
            "direction": "Bullish",
            "confidence": 65,
            "reason": f"Price is testing the Value Area Low (VAL) at ₹{val:,.0f}. A hold here signals buyers defending value — auction favours upside toward POC at ₹{poc:,.0f}.",
            "key_level": val,
        }
    elif at_poc:
        return {
            "direction": "Neutral",
            "confidence": 50,
            "reason": f"Price is at the Point of Control (POC) at ₹{poc:,.0f} — the highest-volume price. The market is in balance. Wait for a directional break above VAH (₹{vah:,.0f}) or below VAL (₹{val:,.0f}).",
            "key_level": poc,
        }
    elif in_value:
        if price > poc:
            return {
                "direction": "Bullish",
                "confidence": 55,
                "reason": f"Price is inside the Value Area and above POC (₹{poc:,.0f}). Buyers are in control within a balanced market. Watch VAH at ₹{vah:,.0f} for a breakout.",
                "key_level": vah,
            }
        else:
            return {
                "direction": "Bearish",
                "confidence": 55,
                "reason": f"Price is inside the Value Area and below POC (₹{poc:,.0f}). Sellers have slight edge. Watch VAL at ₹{val:,.0f} for a breakdown.",
                "key_level": val,
            }
    else:
        return {
            "direction": "Neutral",
            "confidence": 45,
            "reason": f"Price action is inconclusive relative to Value Area (VAL ₹{val:,.0f} — VAH ₹{vah:,.0f}). No clear AMT setup present.",
            "key_level": poc,
        }


def apply_vwap_filter(base_signal: Dict, price: float, vwap: float) -> Dict:
    """
    Strengthen or weaken signal based on VWAP position.
    Bullish + above VWAP → higher confidence.
    Bearish + below VWAP → higher confidence.
    Conflicting → reduce confidence.
    """
    if vwap == 0:
        return base_signal

    above_vwap = price > vwap
    sig = base_signal.copy()

    if sig["direction"] == "Bullish" and above_vwap:
        sig["confidence"] = min(90, sig["confidence"] + 10)
        sig["reason"] += f" Price is also above the 20-day VWAP (₹{vwap:,.0f}), confirming institutional buying bias."
    elif sig["direction"] == "Bearish" and not above_vwap:
        sig["confidence"] = min(90, sig["confidence"] + 10)
        sig["reason"] += f" Price is below the 20-day VWAP (₹{vwap:,.0f}), confirming institutional selling pressure."
    elif sig["direction"] in ("Bullish", "Bearish"):
        sig["confidence"] = max(35, sig["confidence"] - 8)
        sig["reason"] += f" Note: VWAP at ₹{vwap:,.0f} is in conflict — exercise caution."

    return sig


async def generate_signal(symbol: str) -> Dict:
    """Generate a full AMT signal for a given symbol."""
    try:
        loop = asyncio.get_event_loop()
        ticker = yf.Ticker(symbol)

        # Fetch daily data for VWAP + prior session profile
        df_daily = await loop.run_in_executor(
            None, lambda: ticker.history(period="30d", interval="1d")
        )

        if df_daily.empty or len(df_daily) < 3:
            raise ValueError("Insufficient daily data")

        # Volume profile from last 5 sessions
        profile_df = df_daily.tail(5)
        vp = compute_volume_profile(profile_df)
        poc = vp["poc"]
        vah = vp["vah"]
        val = vp["val"]

        # Current price = last close
        price = float(df_daily["Close"].iloc[-1])
        vwap = compute_vwap(df_daily, window=20)

        # Base AMT signal
        base = detect_price_action(price, poc, vah, val)

        # Apply VWAP filter
        signal = apply_vwap_filter(base, price, vwap)

        # Predicted 5-day range based on ATR
        atr = float(df_daily["High"].tail(14).max() - df_daily["Low"].tail(14).min()) / 14
        if signal["direction"] == "Bullish":
            pred_high = round(price + atr * 2, 2)
            pred_low = round(price - atr * 0.5, 2)
        elif signal["direction"] == "Bearish":
            pred_high = round(price + atr * 0.5, 2)
            pred_low = round(price - atr * 2, 2)
        else:
            pred_high = round(price + atr, 2)
            pred_low = round(price - atr, 2)

        return {
            "symbol": symbol,
            "direction": signal["direction"],
            "confidence": signal["confidence"],
            "reason": signal["reason"],
            "key_level": signal["key_level"],
            "predicted_range_high": pred_high,
            "predicted_range_low": pred_low,
            "current_price": price,
            "poc": poc,
            "vah": vah,
            "val": val,
            "vwap": round(vwap, 2),
            "session_date": datetime.now(IST).strftime("%Y-%m-%d"),
        }

    except Exception as e:
        return {
            "symbol": symbol,
            "direction": "Neutral",
            "confidence": 0,
            "reason": f"Signal unavailable: {str(e)}",
            "key_level": 0.0,
            "predicted_range_high": 0.0,
            "predicted_range_low": 0.0,
            "current_price": 0.0,
            "poc": 0.0, "vah": 0.0, "val": 0.0, "vwap": 0.0,
            "session_date": datetime.now(IST).strftime("%Y-%m-%d"),
            "error": str(e),
        }


async def generate_all_signals(symbols: List[str]) -> List[Dict]:
    """Generate signals for all provided symbols concurrently."""
    results = await asyncio.gather(*[generate_signal(s) for s in symbols])
    return list(results)
