"""
Live Strategy Engine — Generates data-driven trade strategy recommendations
based on:
  1. India VIX (volatility regime)
  2. Nifty 50 AMT signal (overall market direction)
  3. Bank Nifty momentum
  4. Individual stock AMT signals (top setups)
  5. Dynamic risk management rules tied to VIX

This module powers the StrategyHub page with real-time, actionable suggestions.
"""

import asyncio
from typing import Dict, List, Optional
from datetime import datetime
import pytz

from app.services.options import get_india_vix
from app.services.amt_signals import generate_all_signals

IST = pytz.timezone("Asia/Kolkata")

# Key instruments for strategy assessment
KEY_INSTRUMENTS = [
    {"symbol": "^NSEI",        "label": "Nifty 50",      "type": "index"},
    {"symbol": "^NSEBANK",     "label": "Bank Nifty",    "type": "index"},
    {"symbol": "RELIANCE.NS",  "label": "Reliance",      "type": "stock"},
    {"symbol": "TCS.NS",       "label": "TCS",           "type": "stock"},
    {"symbol": "HDFCBANK.NS",  "label": "HDFC Bank",     "type": "stock"},
    {"symbol": "INFY.NS",      "label": "Infosys",       "type": "stock"},
    {"symbol": "ICICIBANK.NS", "label": "ICICI Bank",    "type": "stock"},
    {"symbol": "AXISBANK.NS",  "label": "Axis Bank",     "type": "stock"},
]


def _classify_vix(vix: float) -> Dict:
    """Classify VIX level into a volatility regime with labels and guidance."""
    if vix < 11:
        return {
            "regime": "very_low",
            "label": "Extreme Complacency",
            "color": "blue",
            "description": "VIX is abnormally low. Markets are very calm — option premiums are cheap. Consider buying options (long Calls or Puts) as insurance. High probability of a volatility spike.",
            "recommended_approach": "Buy cheap options. Avoid naked option selling.",
            "risk_multiplier": 0.8,  # Slight caution — complacency can reverse
        }
    elif vix < 14:
        return {
            "regime": "low",
            "label": "Low Volatility (Calm Market)",
            "color": "emerald",
            "description": "Market is calm and trending. Option premiums are low — a good time to either buy options cheaply or use spread strategies. Trending strategies work best.",
            "recommended_approach": "Use directional spreads (Bull Call / Bear Put). Favor momentum trades.",
            "risk_multiplier": 1.2,
        }
    elif vix < 18:
        return {
            "regime": "normal",
            "label": "Normal Volatility",
            "color": "amber",
            "description": "Volatility is in the normal range. Both directional and premium collection strategies are viable. Standard risk rules apply.",
            "recommended_approach": "Follow AMT signals. Use 1–2% risk per trade.",
            "risk_multiplier": 1.0,
        }
    elif vix < 22:
        return {
            "regime": "elevated",
            "label": "Elevated Volatility (Caution)",
            "color": "orange",
            "description": "VIX is elevated — markets are nervous. Option premiums are expensive. Reduce position sizes by 25%. Avoid trend-following; watch for reversals.",
            "recommended_approach": "Sell expensive options (straddles/strangles). Reduce position size. Wider stops.",
            "risk_multiplier": 0.75,
        }
    else:
        return {
            "regime": "high",
            "label": "High Fear / Crisis Mode",
            "color": "red",
            "description": "Extreme fear in the market. Option premiums are very expensive. This is the time to buy long options (volatility will fall after spike). Avoid being a net seller.",
            "recommended_approach": "Buy Puts for protection. Consider Long Straddles. Very small positions only.",
            "risk_multiplier": 0.5,
        }


def _classify_market_direction(nifty_signal: Optional[Dict]) -> Dict:
    """Convert a Nifty AMT signal into a market direction summary."""
    if not nifty_signal or nifty_signal.get("confidence", 0) == 0:
        return {"direction": "Neutral", "confidence": 0, "label": "Data unavailable"}

    direction = nifty_signal.get("direction", "Neutral")
    confidence = nifty_signal.get("confidence", 0)

    if direction == "Bullish":
        return {
            "direction": "Bullish",
            "confidence": confidence,
            "label": f"Bullish ({confidence}% confidence)",
            "icon_color": "text-emerald-400",
        }
    elif direction == "Bearish":
        return {
            "direction": "Bearish",
            "confidence": confidence,
            "label": f"Bearish ({confidence}% confidence)",
            "icon_color": "text-red-400",
        }
    else:
        return {
            "direction": "Neutral",
            "confidence": confidence,
            "label": "Neutral / Ranging",
            "icon_color": "text-slate-400",
        }


def _get_option_strategies(vix_regime: str, direction: str, vix: float, nifty_spot: float) -> List[Dict]:
    """
    Recommend F&O strategies based on the VIX regime and market direction.
    Returns a list of strategy objects.
    """
    strategies = []

    def _atm(spot, step=50):
        """Round spot to nearest step for strike estimation."""
        return round(spot / step) * step

    atm = _atm(nifty_spot) if nifty_spot > 0 else 24000
    otm_call = atm + 100
    otm_put = atm - 100
    itm_call = atm - 50
    itm_put = atm + 50

    # ─── Strategy library ───────────────────────────────────────────────────
    STRATEGIES = {
        # BULLISH + LOW/NORMAL VOL
        "bull_call_spread": {
            "name": "Bull Call Spread",
            "type": "option",
            "bias": "Bullish",
            "risk": "Limited",
            "reward": "Limited",
            "vix_preference": "Low–Normal",
            "color": "emerald",
            "setup": f"BUY {atm} CE + SELL {otm_call} CE. Nifty current near ₹{nifty_spot:,.0f}.",
            "reasoning": "With a bullish AMT signal and low VIX, this spread costs less than a naked call and profits up to the sold strike. Defined risk, capped reward.",
            "entry_note": f"Enter if Nifty is above VAH or bouncing off POC. Target: +{otm_call-atm}pts on Nifty.",
            "max_profit": "₹(Sold Strike – Bought Strike) per lot minus premium",
            "max_loss": "Net Premium Paid",
        },
        "long_call": {
            "name": "Long ATM Call (CE)",
            "type": "option",
            "bias": "Bullish",
            "risk": "Premium Only",
            "reward": "Unlimited",
            "vix_preference": "Normal–Low",
            "color": "emerald",
            "setup": f"BUY {atm} CE. Nifty near ₹{nifty_spot:,.0f}.",
            "reasoning": "Straightforward bullish play when momentum is strong. ATM options have the best balance of cost and sensitivity (Delta ≈ 0.5).",
            "entry_note": "Best entered after a confirmed breakout above VAH. Stop-loss: option price halves.",
            "max_profit": "Unlimited above breakeven strike",
            "max_loss": "100% of premium paid",
        },
        # BEARISH + LOW/NORMAL VOL
        "bear_put_spread": {
            "name": "Bear Put Spread",
            "type": "option",
            "bias": "Bearish",
            "risk": "Limited",
            "reward": "Limited",
            "vix_preference": "Low–Normal",
            "color": "red",
            "setup": f"BUY {atm} PE + SELL {otm_put} PE. Nifty near ₹{nifty_spot:,.0f}.",
            "reasoning": "Bearish spread with defined risk. With low-normal VIX, premiums are affordable and this structure limits the cost while maintaining downside exposure.",
            "entry_note": "Enter when price breaks below VAL or fails at POC resistance.",
            "max_profit": "₹(Bought Strike – Sold Strike) per lot minus premium",
            "max_loss": "Net Premium Paid",
        },
        "long_put": {
            "name": "Long ATM Put (PE)",
            "type": "option",
            "bias": "Bearish",
            "risk": "Premium Only",
            "reward": "Substantial",
            "vix_preference": "Normal",
            "color": "red",
            "setup": f"BUY {atm} PE. Nifty near ₹{nifty_spot:,.0f}.",
            "reasoning": "Direct bearish play when the AMT signal is strongly bearish. Buy ATM for optimal Delta exposure.",
            "entry_note": "Best entered on failed retests of VAH or breakdowns below POC.",
            "max_profit": "Strike value above breakeven",
            "max_loss": "100% of premium paid",
        },
        # NEUTRAL / RANGE — SELL PREMIUM
        "short_strangle": {
            "name": "Short Strangle (Sell CE + PE)",
            "type": "option",
            "bias": "Neutral",
            "risk": "Unlimited",
            "reward": "Limited (Full Premium)",
            "vix_preference": "Elevated",
            "color": "purple",
            "setup": f"SELL {otm_call} CE + SELL {otm_put} PE. Nifty near ₹{nifty_spot:,.0f}.",
            "reasoning": "When market is neutral and VIX is elevated, option premiums are expensive. Selling both OTM options collects high premium. Market must stay between strikes to profit.",
            "entry_note": "Set stop loss if market moves more than 1% toward either sold strike. Monitor Delta constantly.",
            "max_profit": "Full premium collected (if market stays inside strikes at expiry)",
            "max_loss": "Theoretically unlimited — must hedge or exit quickly",
        },
        "iron_condor": {
            "name": "Iron Condor",
            "type": "option",
            "bias": "Neutral",
            "risk": "Defined",
            "reward": "Limited (Net Premium)",
            "vix_preference": "Normal–Elevated",
            "color": "purple",
            "setup": f"SELL {otm_call} CE, BUY {otm_call+50} CE, SELL {otm_put} PE, BUY {otm_put-50} PE.",
            "reasoning": "Fully hedged neutral strategy. Collects premium while defining maximum loss on both sides. Best in stable, ranging markets when VIX is moderate.",
            "entry_note": "Enter when market is inside a tight value area and has been consolidating. Exit at 50% profit.",
            "max_profit": "Net credit received (if price stays inside both spreads)",
            "max_loss": "Width of one spread minus net credit",
        },
        # HIGH VIX — BUY VOLATILITY
        "long_straddle": {
            "name": "Long Straddle (Buy CE + PE)",
            "type": "option",
            "bias": "Volatile / Event Play",
            "risk": "Premium",
            "reward": "Unlimited",
            "vix_preference": "High VIX Event Plays",
            "color": "amber",
            "setup": f"BUY {atm} CE + BUY {atm} PE. Nifty near ₹{nifty_spot:,.0f}.",
            "reasoning": "When market is uncertain or a big event (RBI, Budget, Results) is approaching, a straddle profits from a large move in EITHER direction. VIX spike amplifies gains.",
            "entry_note": "Buy before the event. Exit after the big move — Theta burns this position fast if market stays still.",
            "max_profit": "Unlimited — profits if market moves significantly either way",
            "max_loss": "Total premium paid (both legs)",
        },
        # PROTECTIVE
        "protective_put": {
            "name": "Protective Put (Portfolio Hedge)",
            "type": "option",
            "bias": "Hedge",
            "risk": "Put Premium",
            "reward": "Full Upside + Downside Protection",
            "vix_preference": "Rising VIX",
            "color": "slate",
            "setup": f"BUY {otm_put} PE (OTM). Buy against existing stock/index long positions.",
            "reasoning": "When VIX is rising and you have open long positions, buying OTM Puts acts like insurance. Your upside is capped only by the premium cost.",
            "entry_note": "Buy 1 lot of Nifty Put per ~₹8–10 lakh of portfolio exposure.",
            "max_profit": "Unlimited on long portfolio; put gains offset losses",
            "max_loss": "Only the put premium paid",
        },
    }

    # ─── Selection logic ─────────────────────────────────────────────────────
    selected_keys = []

    if vix_regime == "very_low":
        # Complacency — options cheap, buy them
        if direction == "Bullish":
            selected_keys = ["long_call", "bull_call_spread"]
        elif direction == "Bearish":
            selected_keys = ["long_put", "bear_put_spread"]
        else:
            selected_keys = ["long_straddle", "bull_call_spread"]

    elif vix_regime == "low":
        if direction == "Bullish":
            selected_keys = ["bull_call_spread", "long_call"]
        elif direction == "Bearish":
            selected_keys = ["bear_put_spread", "long_put"]
        else:
            selected_keys = ["iron_condor", "short_strangle"]

    elif vix_regime == "normal":
        if direction == "Bullish":
            selected_keys = ["bull_call_spread", "long_call"]
        elif direction == "Bearish":
            selected_keys = ["bear_put_spread", "long_put"]
        else:
            selected_keys = ["iron_condor", "long_straddle"]

    elif vix_regime == "elevated":
        if direction == "Bullish":
            selected_keys = ["bull_call_spread", "protective_put"]
        elif direction == "Bearish":
            selected_keys = ["protective_put", "bear_put_spread"]
        else:
            selected_keys = ["short_strangle", "iron_condor"]

    else:  # high VIX / crisis
        if direction == "Bullish":
            selected_keys = ["long_straddle", "long_call"]
        elif direction == "Bearish":
            selected_keys = ["protective_put", "long_put"]
        else:
            selected_keys = ["long_straddle", "protective_put"]

    # Always ensure we have at most 3, and add a relevant neutral one if fewer
    if len(selected_keys) < 2:
        for k in ["iron_condor", "long_straddle", "bull_call_spread"]:
            if k not in selected_keys:
                selected_keys.append(k)
                break

    return [STRATEGIES[k] for k in selected_keys[:3] if k in STRATEGIES]


def _get_stock_setups(signals: List[Dict]) -> List[Dict]:
    """Format AMT signals as actionable stock trade setups."""
    setups = []
    for sig in signals:
        if sig.get("confidence", 0) < 40 or sig.get("current_price", 0) == 0:
            continue

        direction = sig.get("direction", "Neutral")
        confidence = sig.get("confidence", 0)
        poc = sig.get("poc", 0)
        vah = sig.get("vah", 0)
        val = sig.get("val", 0)
        price = sig.get("current_price", 0)
        symbol = sig.get("symbol", "")

        if direction == "Bullish":
            entry = round(max(val, poc) * 1.001, 2)
            stop = round(val * 0.997, 2)
            target = round(vah * 1.003, 2)
            action = "BUY"
            color = "emerald"
            setup_desc = f"Price is above POC (₹{poc:,.2f}), holding above VAL. Look to buy near POC/VAL with a stop below VAL."
        elif direction == "Bearish":
            entry = round(min(vah, poc) * 0.999, 2)
            stop = round(vah * 1.003, 2)
            target = round(val * 0.997, 2)
            action = "SELL / SHORT"
            color = "red"
            setup_desc = f"Price is below POC (₹{poc:,.2f}), failing below VAH. Look to short near POC/VAH with a stop above VAH."
        else:
            continue  # Skip neutral setups

        # Simple risk/reward
        risk = abs(entry - stop)
        reward = abs(target - entry)
        rr = round(reward / risk, 1) if risk > 0 else 0

        setups.append({
            "symbol": symbol,
            "label": sig.get("label", symbol.replace(".NS", "").replace("^", "")),
            "action": action,
            "direction": direction,
            "confidence": confidence,
            "color": color,
            "entry": entry,
            "stop": stop,
            "target": target,
            "rr_ratio": rr,
            "poc": poc,
            "vah": vah,
            "val": val,
            "current_price": price,
            "reason": sig.get("reason", ""),
            "setup_desc": setup_desc,
        })

    # Sort by confidence descending, take top 6
    setups.sort(key=lambda x: -x["confidence"])
    return setups[:6]


def _get_risk_guidelines(vix: float, vix_regime: str, risk_multiplier: float) -> Dict:
    """Generate position sizing and risk management rules based on current VIX."""
    base_risk_pct = 1.5  # 1.5% base risk per trade

    adjusted_risk_pct = round(base_risk_pct * risk_multiplier, 2)
    max_positions = 6 if risk_multiplier >= 1.0 else (4 if risk_multiplier >= 0.75 else 2)
    
    # Max daily loss limit
    max_daily_loss_pct = round(adjusted_risk_pct * max_positions * 0.6, 1)

    # Option exposure cap based on VIX
    if vix_regime == "very_low" or vix_regime == "low":
        option_note = "Options are cheap — you can buy more lots but keep total premium under 3% of capital."
        stop_wideness = "Normal stops (0.3–0.5% of instrument price)"
    elif vix_regime == "normal":
        option_note = "Standard exposure. Keep total option premium under 2% of capital per trade."
        stop_wideness = "Normal stops (0.3–0.5% of instrument price)"
    elif vix_regime == "elevated":
        option_note = "Options are expensive. Reduce lot size by 25%. Do not buy far OTM options."
        stop_wideness = "Wider stops required (0.5–1% of instrument price)"
    else:
        option_note = "CRISIS ZONE: Extreme premiums. Maximum 1 lot per trade. Prefer buying options (not selling)."
        stop_wideness = "Very wide stops or exit quickly (1–2% of instrument price)"

    return {
        "risk_per_trade_pct": adjusted_risk_pct,
        "max_open_positions": max_positions,
        "max_daily_loss_pct": max_daily_loss_pct,
        "stop_wideness": stop_wideness,
        "option_note": option_note,
        "vix_regime": vix_regime,
        "rules": [
            f"Risk a maximum of {adjusted_risk_pct}% of your total capital per trade (adjusted for VIX {vix:.1f}%)",
            f"Keep a maximum of {max_positions} open positions simultaneously",
            f"Close all positions if total day loss exceeds {max_daily_loss_pct}% of capital",
            "Never average down on a losing trade — AMT invalidation means exit",
            "Always place stop-loss orders before taking a position",
            "For options: Never let a debit spread lose more than 50% of paid premium",
        ],
    }


async def get_live_strategies() -> Dict:
    """
    Main strategy engine — fetches all data, classifies regime, and returns
    a comprehensive set of live strategy recommendations.
    """
    # Concurrently fetch VIX and all AMT signals
    vix_result, signals = await asyncio.gather(
        asyncio.get_event_loop().run_in_executor(None, get_india_vix),
        generate_all_signals([inst["symbol"] for inst in KEY_INSTRUMENTS]),
    )

    vix = vix_result * 100  # Convert to percentage

    # Build a quick label lookup for signal display
    label_map = {inst["symbol"]: inst["label"] for inst in KEY_INSTRUMENTS}
    for sig in signals:
        sig["label"] = label_map.get(sig["symbol"], sig["symbol"])

    # VIX regime classification
    vix_info = _classify_vix(vix)

    # Nifty signal for overall market direction
    nifty_signal = next((s for s in signals if s["symbol"] == "^NSEI"), None)
    market_dir_info = _classify_market_direction(nifty_signal)
    market_direction = market_dir_info["direction"]

    # Bank Nifty signal
    bnk_signal = next((s for s in signals if s["symbol"] == "^NSEBANK"), None)

    # Generate strategy recommendations
    option_strategies = _get_option_strategies(
        vix_info["regime"],
        market_direction,
        vix,
        nifty_signal.get("current_price", 24000) if nifty_signal else 24000,
    )

    stock_setups = _get_stock_setups(signals)

    risk_guidelines = _get_risk_guidelines(
        vix,
        vix_info["regime"],
        vix_info["risk_multiplier"],
    )

    # Overall market summary text
    if market_direction == "Bullish" and vix < 18:
        market_summary = "Markets are trending up with low fear. Favor bullish strategies with clear stop-losses."
    elif market_direction == "Bearish" and vix < 18:
        market_summary = "Bearish trend with calm VIX — controlled selling pressure. Favor bearish strategies."
    elif vix >= 22:
        market_summary = "High VIX indicates fear-driven volatility. Reduce exposure, protect capital. Big moves expected."
    elif vix >= 18:
        market_summary = "Elevated uncertainty. Markets may chop. Avoid trend trades — favor premium selling."
    else:
        market_summary = "Market is neutral and consolidating. Wait for clearer direction before taking large positions."

    return {
        "generated_at": datetime.now(IST).isoformat(),
        "market_summary": market_summary,
        "vix": round(vix, 2),
        "vix_info": vix_info,
        "market_direction": market_dir_info,
        "nifty": {
            "price": nifty_signal.get("current_price", 0) if nifty_signal else 0,
            "poc": nifty_signal.get("poc", 0) if nifty_signal else 0,
            "vah": nifty_signal.get("vah", 0) if nifty_signal else 0,
            "val": nifty_signal.get("val", 0) if nifty_signal else 0,
        },
        "bank_nifty": {
            "price": bnk_signal.get("current_price", 0) if bnk_signal else 0,
            "direction": bnk_signal.get("direction", "Neutral") if bnk_signal else "Neutral",
        },
        "option_strategies": option_strategies,
        "stock_setups": stock_setups,
        "risk_guidelines": risk_guidelines,
    }
