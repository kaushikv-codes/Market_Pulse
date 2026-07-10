"""
Next-Day Market Prediction Engine (AMT Rule-Based)
====================================================
Generates intraday predictions for the NEXT trading session using:
  1. Prior Day OHLC (PDH, PDL, PDC from yesterday's data)
  2. Prior Day Volume Profile (PDVAH, PDVAL, PDPOC)
  3. 5-day trend context (trending up/down/sideways)
  4. India VIX (volatility expectation)
  5. VWAP position (institutional bias)

AMT Opening Type Detection (7 scenarios):
  Gap Up Open Drive     → Opens > PDH
  Open Above Value      → PDVAH < Open < PDH
  Open Upper Value      → PDPOC < Open < PDVAH
  Open At POC           → Open ≈ PDPOC (±0.3%)
  Open Lower Value      → PDVAL < Open < PDPOC
  Open Below Value      → PDL < Open < PDVAL
  Gap Down Open Drive   → Opens < PDL

All outputs are RANGES (not single prices). Confidence < 45% → No Trade warning.
"""

import asyncio
import yfinance as yf
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import pytz

from app.services.volume_profile import compute_volume_profile
from app.services.options import get_india_vix

IST = pytz.timezone("Asia/Kolkata")
TOLERANCE = 0.003  # 0.3% band for "at level"

# ─── Instruments ────────────────────────────────────────────────────────────

SUPPORTED_INSTRUMENTS = {
    "^NSEI":        {"label": "Nifty 50",    "type": "index", "lot": 75,  "step": 50},
    "^NSEBANK":     {"label": "Bank Nifty",  "type": "index", "lot": 30,  "step": 100},
    "RELIANCE.NS":  {"label": "Reliance",    "type": "stock", "lot": 250, "step": 10},
    "TCS.NS":       {"label": "TCS",         "type": "stock", "lot": 150, "step": 10},
    "HDFCBANK.NS":  {"label": "HDFC Bank",   "type": "stock", "lot": 550, "step": 5},
    "INFY.NS":      {"label": "Infosys",     "type": "stock", "lot": 400, "step": 5},
    "ICICIBANK.NS": {"label": "ICICI Bank",  "type": "stock", "lot": 700, "step": 5},
    "AXISBANK.NS":  {"label": "Axis Bank",   "type": "stock", "lot": 1200,"step": 5},
    "KOTAKBANK.NS": {"label": "Kotak Bank",  "type": "stock", "lot": 400, "step": 5},
    "WIPRO.NS":     {"label": "Wipro",       "type": "stock", "lot": 3000,"step": 2},
    "SBIN.NS":      {"label": "SBI",         "type": "stock", "lot": 1500,"step": 2},
    "BAJFINANCE.NS":{"label": "Bajaj Finance","type":"stock", "lot": 125, "step": 20},
}

# IST market session time points (label, hours_decimal)
SESSION_TIMES = [
    ("9:15",  9.25),
    ("9:30",  9.50),
    ("10:00", 10.0),
    ("11:00", 11.0),
    ("12:00", 12.0),
    ("1:30",  13.5),
    ("2:30",  14.5),
    ("3:30",  15.5),
]


# ─── Helpers ────────────────────────────────────────────────────────────────

def _safe(val, default=0.0):
    try:
        f = float(val)
        return f if f == f else default
    except Exception:
        return default


def _pct(a, b):
    return (a - b) / b if b else 0.0


def _round(val, decimals=2):
    return round(float(val), decimals)


def _atm_strike(price: float, step: int) -> int:
    return round(price / step) * step


# ─── Data Fetching ──────────────────────────────────────────────────────────

async def _fetch_data(symbol: str, loop) -> Optional[pd.DataFrame]:
    """Fetch 30 days of daily OHLCV data."""
    try:
        ticker = yf.Ticker(symbol)
        df = await loop.run_in_executor(
            None, lambda: ticker.history(period="30d", interval="1d")
        )
        if df.empty or len(df) < 3:
            return None
        df.index = pd.to_datetime(df.index, utc=True).tz_convert(IST)
        return df
    except Exception:
        return None


async def _fetch_intraday(symbol: str, loop) -> Optional[pd.DataFrame]:
    """Fetch yesterday's 15-min data for volume profile."""
    try:
        ticker = yf.Ticker(symbol)
        df = await loop.run_in_executor(
            None, lambda: ticker.history(period="2d", interval="15m")
        )
        if df.empty:
            return None
        df.index = pd.to_datetime(df.index, utc=True).tz_convert(IST)
        # Filter to only yesterday's trading hours
        today = datetime.now(IST).date()
        yesterday = today - timedelta(days=1)
        # Go back more if yesterday is weekend
        for i in range(1, 5):
            candidate = today - timedelta(days=i)
            mask = df.index.date == candidate
            if mask.sum() > 5:
                yesterday = candidate
                break
        day_df = df[df.index.date == yesterday]
        return day_df if len(day_df) > 3 else None
    except Exception:
        return None


# ─── ATR Calculation ─────────────────────────────────────────────────────────

def _calc_atr(df: pd.DataFrame, period: int = 14) -> float:
    """Average True Range over `period` days."""
    h = df["High"].values
    l = df["Low"].values
    c = df["Close"].values
    tr = []
    for i in range(1, len(h)):
        tr.append(max(h[i] - l[i], abs(h[i] - c[i-1]), abs(l[i] - c[i-1])))
    if not tr:
        return (h[-1] - l[-1]) if len(h) else 50.0
    return float(np.mean(tr[-period:]))


# ─── Trend Context ────────────────────────────────────────────────────────────

def _trend_context(df: pd.DataFrame) -> Dict:
    """Determine 5-day trend: Uptrend, Downtrend, or Sideways."""
    if len(df) < 6:
        return {"trend": "Sideways", "strength": 50}
    recent = df.tail(6)
    closes = recent["Close"].values
    # Linear regression slope
    x = np.arange(len(closes))
    slope = np.polyfit(x, closes, 1)[0]
    atr = _calc_atr(df, 5)
    pct_slope = slope / closes[0] * 100 if closes[0] else 0

    if pct_slope > 0.4:
        strength = min(90, int(50 + pct_slope * 20))
        return {"trend": "Uptrend", "strength": strength}
    elif pct_slope < -0.4:
        strength = min(90, int(50 + abs(pct_slope) * 20))
        return {"trend": "Downtrend", "strength": strength}
    else:
        return {"trend": "Sideways", "strength": max(30, 70 - abs(int(pct_slope * 50)))}


# ─── Opening Scenario ─────────────────────────────────────────────────────────

def _classify_opening(est_open: float, pdh: float, pdl: float,
                       pdvah: float, pdval: float, pdpoc: float) -> Dict:
    """
    Classify the expected opening type based on AMT framework.
    Returns scenario dict with bias, confidence delta, and plain-English description.
    """
    # Gap definitions
    gap_pct = _pct(est_open, (pdh + pdl) / 2) * 100

    if est_open > pdh * (1 + TOLERANCE):
        return {
            "code": "GAP_UP_DRIVE",
            "label": "Gap Up — Open Drive",
            "bias": "Bullish",
            "confidence_delta": 15,
            "color": "emerald",
            "description": (
                f"Market is expected to open ABOVE Prior Day High (PDH ₹{pdh:,.0f}). "
                "This is the most bullish scenario — the gap itself is a statement of intent. "
                "First 15 minutes usually see a continuation drive higher. "
                "Weak hands who shorted will be forced to cover, adding buying pressure."
            ),
            "opening_behavior": (
                "If price stays above PDH after the first 15 min → Buy dips to PDH as support. "
                "If price falls back inside PDH → Gap fade, switch to bearish."
            ),
            "first_entry_zone": "On first pullback to PDH (if held as support)",
            "invalidation": f"Close below PDH (₹{pdh:,.0f}) within first 30 min → exit longs",
        }

    elif est_open > pdvah * (1 + TOLERANCE):
        return {
            "code": "OPEN_ABOVE_VALUE",
            "label": "Open Above Value Area",
            "bias": "Bullish",
            "confidence_delta": 10,
            "color": "emerald",
            "description": (
                f"Opening above Prior Day Value Area High (PDVAH ₹{pdvah:,.0f}) but below PDH. "
                "Buyers are in control pre-market. Market will likely test PDH as first target. "
                "Strong sessions don't return to fill value area — weakness means gap fill attempt."
            ),
            "opening_behavior": (
                "Watch: Does price accept above PDVAH for 15+ min? "
                "Yes → Bullish continuation. No (falls back into VA) → Reversal risk."
            ),
            "first_entry_zone": f"On open or pullback to PDVAH (₹{pdvah:,.0f}–₹{pdvah*1.002:,.0f})",
            "invalidation": f"Price falls back below PDVAH (₹{pdvah:,.0f}) and stays for 15 min",
        }

    elif est_open > pdpoc * (1 + TOLERANCE):
        return {
            "code": "OPEN_UPPER_VALUE",
            "label": "Open in Upper Value Area",
            "bias": "Neutral-Bullish",
            "confidence_delta": 5,
            "color": "amber",
            "description": (
                f"Opening between POC (₹{pdpoc:,.0f}) and PDVAH (₹{pdvah:,.0f}). "
                "Market is balanced but buyers have slight edge — they're holding above POC. "
                "Balanced opens often see rotation: test VAH then POC then VAH again. "
                "Wait for a break of VAH (bullish) or POC (bearish) before committing."
            ),
            "opening_behavior": (
                "First move direction often reverses. Let the first 15-min candle complete. "
                "Trade the BREAKOUT of that range, not the open itself."
            ),
            "first_entry_zone": f"Above PDVAH (₹{pdvah:,.0f}) for long, below POC (₹{pdpoc:,.0f}) for short",
            "invalidation": "Opposite side of first 15-min candle range",
        }

    elif abs(_pct(est_open, pdpoc)) <= TOLERANCE:
        return {
            "code": "OPEN_AT_POC",
            "label": "Open At Point of Control",
            "bias": "Neutral",
            "confidence_delta": -10,
            "color": "slate",
            "description": (
                f"Opening at the Point of Control (POC ₹{pdpoc:,.0f}) — the highest-volume price level. "
                "This is the most balanced scenario. The market needs a catalyst to break either way. "
                "These sessions often have SLOW morning action followed by a directional break. "
                "Low confidence — best to wait for at least 30 minutes before entering."
            ),
            "opening_behavior": (
                "POC = fair price. Neither buyers nor sellers have an edge. "
                "Watch for VWAP and first 30-min range break before acting."
            ),
            "first_entry_zone": f"Only after a confirmed break of PDVAH (₹{pdvah:,.0f}) or PDVAL (₹{pdval:,.0f})",
            "invalidation": "No trade unless one of the key levels breaks cleanly",
        }

    elif est_open > pdval * (1 - TOLERANCE):
        return {
            "code": "OPEN_LOWER_VALUE",
            "label": "Open in Lower Value Area",
            "bias": "Neutral-Bearish",
            "confidence_delta": 5,
            "color": "orange",
            "description": (
                f"Opening between PDVAL (₹{pdval:,.0f}) and POC (₹{pdpoc:,.0f}). "
                "Sellers have slight control — price is below where most yesterday's trade happened. "
                "Market may try to recover to POC first. If POC is rejected, expect a VAL test or break."
            ),
            "opening_behavior": (
                "Short the first rally into POC if it fails. "
                "Or wait for VAL breakdown for a confirmed bearish trade."
            ),
            "first_entry_zone": f"Short near POC rejection (₹{pdpoc:,.0f}–₹{pdpoc*0.998:,.0f})",
            "invalidation": f"Price reclaims POC (₹{pdpoc:,.0f}) and holds for 15 min → switch to neutral",
        }

    elif est_open > pdl * (1 - TOLERANCE):
        return {
            "code": "OPEN_BELOW_VALUE",
            "label": "Open Below Value Area",
            "bias": "Bearish",
            "confidence_delta": 10,
            "color": "red",
            "description": (
                f"Opening below Prior Day Value Area Low (PDVAL ₹{pdval:,.0f}) but above PDL. "
                "Sellers are in control. Market rejected prior day's lower boundary. "
                "If price cannot recover into the value area within 30 min, expect further decline toward PDL."
            ),
            "opening_behavior": (
                "Bounce to PDVAL is a shorting opportunity if it fails there. "
                "Strong bearish sessions don't re-enter the value area."
            ),
            "first_entry_zone": f"Short the bounce to PDVAL (₹{pdval:,.0f}–₹{pdval*0.998:,.0f})",
            "invalidation": f"Price reclaims PDVAL (₹{pdval:,.0f}) and accepts above for 15 min",
        }

    else:
        return {
            "code": "GAP_DOWN_DRIVE",
            "label": "Gap Down — Open Drive",
            "bias": "Bearish",
            "confidence_delta": 15,
            "color": "red",
            "description": (
                f"Market is expected to open BELOW Prior Day Low (PDL ₹{pdl:,.0f}). "
                "This is the most bearish scenario — aggressive overnight selling. "
                "First 15 minutes often see continued selling as stop-losses trigger. "
                "Longs from yesterday are trapped and will be forced to exit."
            ),
            "opening_behavior": (
                "If price stays below PDL after first 15 min → Short rallies to PDL as resistance. "
                "If price reverses above PDL → Exhaustion gap, potential sharp reversal — exit shorts."
            ),
            "first_entry_zone": f"On first rally back to PDL (if it becomes resistance)",
            "invalidation": f"Close above PDL (₹{pdl:,.0f}) within first 30 min → exit shorts",
        }


# ─── Intraday Path Generator ──────────────────────────────────────────────────

def _build_intraday_path(
    scenario_code: str,
    est_open: float,
    pdh: float, pdl: float,
    pdvah: float, pdval: float, pdpoc: float,
    atr: float,
    vix: float,
    trend: str,
) -> List[Dict]:
    """
    Build a deterministic intraday predicted price path with ranges.
    Returns 8 time points, each with:
      time, time_label, price_mid, price_low, price_high
    """
    # Volatility scaling: VIX adjusts expected intraday range
    vix_scale = max(0.6, min(2.0, vix / 14.0))  # normalize around VIX=14 as baseline
    daily_range_estimate = atr * vix_scale
    half = daily_range_estimate / 2

    path = []

    # === Scenario: GAP_UP_DRIVE ===
    if scenario_code == "GAP_UP_DRIVE":
        targets = [
            est_open,                          # 9:15 open
            est_open + atr * 0.2,             # 9:30 initial drive
            pdh + atr * 0.3,                  # 10:00 first target above PDH
            pdh + atr * 0.5,                  # 11:00 continuation
            pdh + atr * 0.6,                  # 12:00 mid-day hold
            pdh + atr * 0.7,                  # 13:30 afternoon
            pdh + atr * 0.8,                  # 14:30 day high attempt
            pdh + atr * 0.65,                 # 15:30 close (slight fade)
        ]
        band = atr * 0.15 * vix_scale

    # === Scenario: OPEN_ABOVE_VALUE ===
    elif scenario_code == "OPEN_ABOVE_VALUE":
        targets = [
            est_open,
            est_open + atr * 0.1,
            pdh - atr * 0.1,                  # test PDH
            pdh + atr * 0.1 if trend == "Uptrend" else pdvah + atr * 0.2,
            pdh - atr * 0.05,
            pdvah + atr * 0.3,
            pdvah + atr * 0.4,
            pdvah + atr * 0.35,
        ]
        band = atr * 0.12 * vix_scale

    # === Scenario: OPEN_UPPER_VALUE (balanced-bullish) ===
    elif scenario_code == "OPEN_UPPER_VALUE":
        if trend == "Uptrend":
            targets = [
                est_open,
                est_open - atr * 0.1,         # initial dip (trap)
                pdvah - atr * 0.1,
                pdvah + atr * 0.1,            # breakout of VAH
                pdvah + atr * 0.25,
                pdvah + atr * 0.35,
                pdvah + atr * 0.4,
                pdvah + atr * 0.3,
            ]
        else:
            targets = [
                est_open,
                est_open + atr * 0.1,         # morning pop
                pdvah - atr * 0.05,
                pdpoc + atr * 0.1,            # return to POC
                pdpoc,
                pdpoc - atr * 0.1,
                pdval + atr * 0.2,
                pdpoc - atr * 0.05,
            ]
        band = atr * 0.10 * vix_scale

    # === Scenario: OPEN_AT_POC (balanced/neutral) ===
    elif scenario_code == "OPEN_AT_POC":
        # Rotate between VAH and VAL
        targets = [
            pdpoc,
            pdpoc + atr * 0.05,
            pdvah - atr * 0.1,
            pdpoc - atr * 0.05,
            pdpoc,
            pdvah - atr * 0.2 if trend == "Downtrend" else pdvah - atr * 0.1,
            pdpoc + atr * 0.1,
            pdpoc + atr * 0.05,
        ]
        band = atr * 0.08 * vix_scale

    # === Scenario: OPEN_LOWER_VALUE (balanced-bearish) ===
    elif scenario_code == "OPEN_LOWER_VALUE":
        if trend == "Downtrend":
            targets = [
                est_open,
                est_open + atr * 0.1,
                pdpoc - atr * 0.1,
                pdval + atr * 0.05,
                pdval - atr * 0.1,            # VAL breakdown
                pdval - atr * 0.25,
                pdl + atr * 0.2,
                pdval - atr * 0.2,
            ]
        else:
            targets = [
                est_open,
                est_open + atr * 0.15,
                pdpoc - atr * 0.05,
                pdpoc,
                pdvah - atr * 0.2,
                pdpoc - atr * 0.1,
                pdval + atr * 0.15,
                pdpoc - atr * 0.05,
            ]
        band = atr * 0.10 * vix_scale

    # === Scenario: OPEN_BELOW_VALUE ===
    elif scenario_code == "OPEN_BELOW_VALUE":
        targets = [
            est_open,
            est_open - atr * 0.1,
            pdval - atr * 0.1,
            pdl + atr * 0.1,
            pdl - atr * 0.0 if trend == "Downtrend" else pdval - atr * 0.15,
            pdl - atr * 0.1,
            pdl - atr * 0.2,
            pdl - atr * 0.1,
        ]
        band = atr * 0.12 * vix_scale

    # === Scenario: GAP_DOWN_DRIVE ===
    else:
        targets = [
            est_open,
            est_open - atr * 0.2,
            pdl - atr * 0.3,
            pdl - atr * 0.5,
            pdl - atr * 0.6,
            pdl - atr * 0.7,
            pdl - atr * 0.8,
            pdl - atr * 0.65,
        ]
        band = atr * 0.15 * vix_scale

    for i, (label, _) in enumerate(SESSION_TIMES):
        mid = _round(targets[i])
        path.append({
            "time": label,
            "mid": mid,
            "low": _round(mid - band),
            "high": _round(mid + band),
        })

    return path


# ─── Entry / Stop / Target Zones ─────────────────────────────────────────────

def _calc_trade_levels(
    scenario_code: str, bias: str,
    pdh: float, pdl: float,
    pdvah: float, pdval: float, pdpoc: float,
    atr: float,
) -> Dict:
    """
    Compute entry zone, stop zone, and target zone for each bias.
    Returns ranges (not single prices) for safety.
    """
    entry_margin = atr * 0.05
    stop_margin = atr * 0.08

    if bias in ("Bullish",):
        if scenario_code == "GAP_UP_DRIVE":
            entry_low = _round(pdh - entry_margin)
            entry_high = _round(pdh + entry_margin * 0.5)
            stop_low = _round(pdh - atr * 0.3)
            stop_high = _round(pdh - atr * 0.15)
            target_1 = _round(pdh + atr * 0.5)
            target_2 = _round(pdh + atr * 1.0)
        elif scenario_code == "OPEN_ABOVE_VALUE":
            entry_low = _round(pdvah - entry_margin)
            entry_high = _round(pdvah + entry_margin * 0.5)
            stop_low = _round(pdvah - atr * 0.25)
            stop_high = _round(pdvah - atr * 0.1)
            target_1 = _round(pdh - atr * 0.05)
            target_2 = _round(pdh + atr * 0.3)
        else:  # OPEN_UPPER_VALUE / OPEN_AT_POC
            entry_low = _round(pdpoc - entry_margin)
            entry_high = _round(pdvah + entry_margin * 0.5)
            stop_low = _round(pdval - atr * 0.1)
            stop_high = _round(pdval + atr * 0.1)
            target_1 = _round(pdvah + atr * 0.2)
            target_2 = _round(pdh - atr * 0.1)

    else:  # Bearish
        if scenario_code == "GAP_DOWN_DRIVE":
            entry_low = _round(pdl - entry_margin * 0.5)
            entry_high = _round(pdl + entry_margin)
            stop_low = _round(pdl + atr * 0.15)
            stop_high = _round(pdl + atr * 0.3)
            target_1 = _round(pdl - atr * 0.5)
            target_2 = _round(pdl - atr * 1.0)
        elif scenario_code == "OPEN_BELOW_VALUE":
            entry_low = _round(pdval - entry_margin * 0.5)
            entry_high = _round(pdval + entry_margin)
            stop_low = _round(pdval + atr * 0.1)
            stop_high = _round(pdval + atr * 0.25)
            target_1 = _round(pdl + atr * 0.05)
            target_2 = _round(pdl - atr * 0.3)
        else:
            entry_low = _round(pdpoc - entry_margin * 0.5)
            entry_high = _round(pdvah + entry_margin)
            stop_low = _round(pdvah + atr * 0.1)
            stop_high = _round(pdvah + atr * 0.25)
            target_1 = _round(pdval - atr * 0.2)
            target_2 = _round(pdl + atr * 0.1)

    risk = abs(((entry_low + entry_high) / 2) - ((stop_low + stop_high) / 2))
    reward = abs(((entry_low + entry_high) / 2) - target_1)
    rr = _round(reward / risk, 1) if risk > 0 else 0.0

    return {
        "entry_zone": {"low": entry_low, "high": entry_high},
        "stop_zone": {"low": stop_low, "high": stop_high},
        "target_1": target_1,
        "target_2": target_2,
        "rr_ratio": rr,
    }


# ─── Option Strategy Selector ─────────────────────────────────────────────────

def _pick_option_strategy(
    bias: str, scenario_code: str, vix: float,
    current_price: float, atr: float, step: int
) -> Dict:
    """Suggest the best option strategy for the predicted move."""
    atm = _atm_strike(current_price, step)
    otm_call = atm + step * 2
    otm_put = atm - step * 2

    if bias == "Bullish":
        if vix < 14:
            return {
                "name": "Bull Call Spread",
                "action": f"BUY {atm} CE + SELL {otm_call} CE",
                "rationale": (
                    f"Bullish bias with low VIX ({vix:.1f}%) — options are cheap. "
                    f"Buy ATM Call ({atm}) and sell OTM Call ({otm_call}) to reduce cost. "
                    "Profit if price closes above your entry strike by expiry."
                ),
                "best_entry_time": "9:15–9:45 AM on confirmation of bullish opening",
                "exit": "Exit at 50% profit OR if price breaks below stop zone",
                "risk": "Net debit paid (defined risk)",
            }
        else:
            return {
                "name": "Long ATM Call (CE)",
                "action": f"BUY {atm} CE",
                "rationale": (
                    f"Bullish bias. Direct long call gives full upside. "
                    f"VIX at {vix:.1f}% — don't over-leverage. 1 lot only."
                ),
                "best_entry_time": "First 30 min — only after price accepts above entry zone",
                "exit": "Exit if option loses 40% of value OR stop zone hit",
                "risk": "Premium paid only",
            }

    elif bias == "Bearish":
        if vix < 14:
            return {
                "name": "Bear Put Spread",
                "action": f"BUY {atm} PE + SELL {otm_put} PE",
                "rationale": (
                    f"Bearish bias with low VIX ({vix:.1f}%) — options are cheap. "
                    f"Buy ATM Put ({atm}) and sell OTM Put ({otm_put}) to reduce cost."
                ),
                "best_entry_time": "9:15–9:45 AM on confirmation of bearish opening",
                "exit": "Exit at 50% profit OR if price breaks above stop zone",
                "risk": "Net debit paid (defined risk)",
            }
        else:
            return {
                "name": "Long ATM Put (PE)",
                "action": f"BUY {atm} PE",
                "rationale": (
                    f"Bearish bias. Direct long put for downside move. "
                    f"VIX at {vix:.1f}% — premiums are elevated, keep size small."
                ),
                "best_entry_time": "First 30 min — only after price rejects from stop zone",
                "exit": "Exit if option loses 40% of value OR stop zone hit",
                "risk": "Premium paid only",
            }

    else:  # Neutral
        return {
            "name": "No Option Trade (Wait)",
            "action": "Do not enter any option position",
            "rationale": (
                "Neutral/Balanced opening. Options decay fast (Theta) on range-bound days. "
                "Wait for a confirmed directional break before entering any option trade."
            ),
            "best_entry_time": "After 10:00 AM once direction is clear",
            "exit": "N/A",
            "risk": "N/A",
        }


# ─── Confidence Calculation ───────────────────────────────────────────────────

def _compute_confidence(
    scenario_confidence_delta: int,
    trend: str, trend_strength: int,
    amt_confidence: int,
    bias: str,
    vix: float,
) -> int:
    """
    Holistic confidence score for the prediction.
    Base: 60. Adjustments: scenario delta, trend alignment, VIX.
    """
    base = 60

    # Scenario delta
    base += scenario_confidence_delta

    # Trend alignment
    if (bias == "Bullish" and trend == "Uptrend") or (bias == "Bearish" and trend == "Downtrend"):
        base += min(15, int(trend_strength * 0.15))
    elif trend == "Sideways":
        base -= 5
    else:
        base -= 10  # Counter-trend: reduce confidence

    # VIX penalty (high VIX = noisy, less predictable)
    if vix > 22:
        base -= 15
    elif vix > 18:
        base -= 8
    elif vix < 12:
        base -= 5  # Very low VIX: possible surprise reversal

    # AMT signal alignment
    base += int((amt_confidence - 50) * 0.2)

    return max(30, min(88, base))


# ─── Key Levels: Market Hours Explanation ─────────────────────────────────────

def _session_notes(scenario_code: str, bias: str, pdvah: float, pdval: float, pdpoc: float) -> List[Dict]:
    """
    Plain-English notes for each important time window of the day.
    """
    opening_note = {
        "GAP_UP_DRIVE": "Opening gap above PDH. Watch first 15-min candle. If holds above PDH → buy dips.",
        "OPEN_ABOVE_VALUE": f"Opens above PDVAH (₹{pdvah:,.0f}). Bullish. Weakness back into VA = warning.",
        "OPEN_UPPER_VALUE": "Opens in upper VA. Wait for VAH breakout or POC breakdown. No rush.",
        "OPEN_AT_POC": f"Opens at POC (₹{pdpoc:,.0f}). Balanced. Wait 30 min for direction to establish.",
        "OPEN_LOWER_VALUE": f"Opens below POC. Bearish lean. Short rallies to POC (₹{pdpoc:,.0f}).",
        "OPEN_BELOW_VALUE": f"Opens below PDVAL (₹{pdval:,.0f}). Bearish. Short bounce to VAL.",
        "GAP_DOWN_DRIVE": "Opening gap below PDL. Very bearish. Short first bounce to PDL.",
    }.get(scenario_code, "Watch opening for direction.")

    return [
        {
            "time_window": "9:15–9:45 AM",
            "label": "Opening Drive",
            "note": opening_note,
            "action": "Observe only. Let market show its hand. Place entry order only after confirmation.",
        },
        {
            "time_window": "9:45–10:30 AM",
            "label": "Initial Balance",
            "note": "The first hour's high and low define the 'Initial Balance' (IB). This is the key range for the day.",
            "action": (
                "BUY breakout above IB high (if bullish bias) OR "
                "SELL breakdown below IB low (if bearish bias). "
                "Wait for a 15-min candle close outside the IB."
            ),
        },
        {
            "time_window": "10:30 AM–12:00 PM",
            "label": "Mid-Morning Continuation",
            "note": "If trend is established, this period sees continuation. If price reverses back into IB → chop day.",
            "action": (
                "Trail stop if in a winning trade. "
                "Do NOT enter new positions if price reverses back into IB range."
            ),
        },
        {
            "time_window": "12:00–1:30 PM",
            "label": "Midday Consolidation",
            "note": "Volume typically drops. Price often consolidates or drifts. Not the best time to enter new trades.",
            "action": "Manage existing positions. Move stops to breakeven or small profit. Avoid new entries.",
        },
        {
            "time_window": "1:30–2:30 PM",
            "label": "Post-Lunch Reaction",
            "note": "European markets open. Volume picks up. This often gives a secondary signal or retest of key levels.",
            "action": (
                "If your trade is in profit → Hold and let it run to target. "
                "If still waiting → This is the LAST good entry window for intraday trades."
            ),
        },
        {
            "time_window": "2:30–3:30 PM",
            "label": "Power Hour (Final Hour)",
            "note": "Highest volume of the day. Market makers square positions. Can see sharp moves.",
            "action": (
                "If you are in profit → Book at least 50–75% before 3:15 PM. "
                "Do NOT hold highly leveraged options into close — Theta decay spikes."
            ),
        },
    ]


# ─── Main Engine ──────────────────────────────────────────────────────────────

async def get_next_day_prediction(symbol: str) -> Dict:
    """
    Full next-day AMT prediction for a given symbol.
    Returns all levels, intraday path, entry/stop/target zones, option strategy,
    and session-by-session notes.
    """
    meta = SUPPORTED_INSTRUMENTS.get(symbol, {"label": symbol, "type": "stock", "lot": 1, "step": 5})
    loop = asyncio.get_event_loop()

    # ── Fetch data concurrently ──────────────────────────────────────────────
    df_daily, intraday_df, vix_raw = await asyncio.gather(
        _fetch_data(symbol, loop),
        _fetch_intraday(symbol, loop),
        asyncio.get_event_loop().run_in_executor(None, get_india_vix),
    )

    vix = (vix_raw or 0.0) * 100

    if df_daily is None or len(df_daily) < 3:
        return {
            "symbol": symbol,
            "label": meta["label"],
            "error": "Insufficient market data. Try again during market hours.",
            "confidence": 0,
        }

    # ── Prior Day OHLC ───────────────────────────────────────────────────────
    # Use the second-to-last row as "prior day" (last row = today)
    pd_row = df_daily.iloc[-2]
    pdh = _round(_safe(pd_row.get("High", 0) if isinstance(pd_row, pd.Series) else pd_row["High"]))
    pdl = _round(_safe(pd_row.get("Low", 0) if isinstance(pd_row, pd.Series) else pd_row["Low"]))
    pdo = _round(_safe(pd_row.get("Open", 0) if isinstance(pd_row, pd.Series) else pd_row["Open"]))
    pdc = _round(_safe(pd_row.get("Close", 0) if isinstance(pd_row, pd.Series) else pd_row["Close"]))

    # ── Prior Day Volume Profile ─────────────────────────────────────────────
    if intraday_df is not None and len(intraday_df) > 5:
        vp = compute_volume_profile(intraday_df, num_bins=40)
    else:
        # Fallback: use last 2 days of daily data
        vp = compute_volume_profile(df_daily.tail(2), num_bins=20)

    pdpoc = _round(vp["poc"]) or pdc
    pdvah = _round(vp["vah"]) or pdh * 0.998
    pdval = _round(vp["val"]) or pdl * 1.002

    # Sanity check: ensure pdval < pdpoc < pdvah
    if not (pdval < pdpoc < pdvah):
        spread = (pdh - pdl) * 0.35
        pdpoc = _round((pdh + pdl) / 2)
        pdvah = _round(pdpoc + spread)
        pdval = _round(pdpoc - spread)

    # ── Current Price + VWAP ─────────────────────────────────────────────────
    current_price = _round(_safe(df_daily["Close"].iloc[-1]))
    vwap = 0.0
    try:
        typical = (df_daily["High"] + df_daily["Low"] + df_daily["Close"]) / 3
        vwap = _round(float((typical * df_daily["Volume"]).sum() / df_daily["Volume"].sum()))
    except Exception:
        pass

    # ── ATR ──────────────────────────────────────────────────────────────────
    atr = _round(_calc_atr(df_daily, 14))

    # ── Trend Context ────────────────────────────────────────────────────────
    trend_ctx = _trend_context(df_daily)
    trend = trend_ctx["trend"]
    trend_strength = trend_ctx["strength"]

    # ── Estimated Opening Price ──────────────────────────────────────────────
    # Simple estimate: prior close ± trend drift (0.2% of ATR direction)
    trend_drift = atr * 0.02
    if trend == "Uptrend":
        est_open = _round(pdc + trend_drift)
    elif trend == "Downtrend":
        est_open = _round(pdc - trend_drift)
    else:
        est_open = pdc

    # ── Opening Scenario ─────────────────────────────────────────────────────
    scenario = _classify_opening(est_open, pdh, pdl, pdvah, pdval, pdpoc)
    scenario_code = scenario["code"]
    bias = scenario["bias"].split("-")[0].strip()  # normalize "Neutral-Bullish" → "Neutral"
    if "Bullish" in scenario["bias"] and "Neutral" not in scenario["bias"]:
        bias = "Bullish"
    elif "Bearish" in scenario["bias"] and "Neutral" not in scenario["bias"]:
        bias = "Bearish"
    else:
        bias = "Neutral"

    # ── AMT Signal for confidence ────────────────────────────────────────────
    from app.services.amt_signals import generate_signal
    try:
        amt_sig = await generate_signal(symbol)
        amt_confidence = amt_sig.get("confidence", 50)
    except Exception:
        amt_confidence = 50

    # ── Confidence ───────────────────────────────────────────────────────────
    confidence = _compute_confidence(
        scenario["confidence_delta"],
        trend, trend_strength,
        amt_confidence,
        bias, vix,
    )

    # Safety gate: if confidence < 45 → no trade
    no_trade = confidence < 45 or scenario_code == "OPEN_AT_POC"

    # ── Intraday Path ────────────────────────────────────────────────────────
    intraday_path = _build_intraday_path(
        scenario_code, est_open,
        pdh, pdl, pdvah, pdval, pdpoc,
        atr, vix, trend,
    )

    # ── Trade Levels ─────────────────────────────────────────────────────────
    levels = _calc_trade_levels(
        scenario_code, bias,
        pdh, pdl, pdvah, pdval, pdpoc, atr,
    )

    # ── Option Strategy ──────────────────────────────────────────────────────
    opt_strat = _pick_option_strategy(
        bias, scenario_code, vix,
        current_price, atr, meta["step"],
    )

    # ── Session Notes ────────────────────────────────────────────────────────
    session_notes = _session_notes(scenario_code, bias, pdvah, pdval, pdpoc)

    # ── Summary text ─────────────────────────────────────────────────────────
    if no_trade:
        summary = (
            f"⚠️ LOW CONFIDENCE ({confidence}%): Market structure is ambiguous for {meta['label']}. "
            "The AMT analysis does not produce a clear directional edge for tomorrow. "
            "Best action: Stay on the sidelines until a clearer setup forms. "
            "Patience protects capital."
        )
    elif bias == "Bullish":
        summary = (
            f"AMT analysis for {meta['label']} shows a BULLISH bias for tomorrow's session "
            f"({confidence}% confidence). Prior day closed near value area high with "
            f"{'uptrend support' if trend == 'Uptrend' else 'sideways context'}. "
            f"Look to buy near ₹{levels['entry_zone']['low']:,.0f}–₹{levels['entry_zone']['high']:,.0f} "
            f"with a stop below ₹{levels['stop_zone']['high']:,.0f}."
        )
    else:
        summary = (
            f"AMT analysis for {meta['label']} shows a BEARISH bias for tomorrow's session "
            f"({confidence}% confidence). Prior day closed near value area low with "
            f"{'downtrend pressure' if trend == 'Downtrend' else 'mixed context'}. "
            f"Look to short near ₹{levels['entry_zone']['low']:,.0f}–₹{levels['entry_zone']['high']:,.0f} "
            f"with a stop above ₹{levels['stop_zone']['low']:,.0f}."
        )

    return {
        "symbol": symbol,
        "label": meta["label"],
        "instrument_type": meta["type"],
        "generated_at": datetime.now(IST).isoformat(),
        "session_date": (datetime.now(IST) + timedelta(days=1)).strftime("%d %b %Y"),
        "confidence": confidence,
        "no_trade": no_trade,
        "bias": bias,
        "summary": summary,
        "trend": trend,
        "trend_strength": trend_strength,
        "vix": _round(vix),
        # Prior Day Reference Levels
        "prior_day": {
            "open": pdo, "high": pdh, "low": pdl, "close": pdc,
        },
        "value_area": {
            "poc": pdpoc, "vah": pdvah, "val": pdval,
        },
        "current_price": current_price,
        "estimated_open": est_open,
        "atr": atr,
        "vwap": vwap,
        # Scenario
        "scenario": {
            "code": scenario_code,
            "label": scenario["label"],
            "bias_label": scenario["bias"],
            "color": scenario["color"],
            "description": scenario["description"],
            "opening_behavior": scenario["opening_behavior"],
            "first_entry_zone": scenario["first_entry_zone"],
            "invalidation": scenario["invalidation"],
        },
        # Trade levels
        "entry_zone": levels["entry_zone"],
        "stop_zone": levels["stop_zone"],
        "target_1": levels["target_1"],
        "target_2": levels["target_2"],
        "rr_ratio": levels["rr_ratio"],
        # Options
        "option_strategy": opt_strat,
        # Chart data
        "intraday_path": intraday_path,
        # Session-by-session notes
        "session_notes": session_notes,
    }
