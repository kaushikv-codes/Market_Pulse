"""
Volume Profile service — computes POC, VAH, VAL from OHLCV data.
Uses price bucket distribution across TPO (Time Price Opportunity) counts.
"""

import numpy as np
import pandas as pd
from typing import Dict, Optional
import yfinance as yf
import asyncio


def compute_volume_profile(df: pd.DataFrame, num_bins: int = 50) -> Dict:
    """
    Given a DataFrame with High, Low, Close, Volume columns,
    compute the Volume Profile: POC, VAH, VAL.

    Value Area = price range containing 70% of total volume.
    POC = price level with highest volume.
    VAH = upper boundary of value area.
    VAL = lower boundary of value area.
    """
    if df.empty:
        return {"poc": 0.0, "vah": 0.0, "val": 0.0}

    price_min = df["Low"].min()
    price_max = df["High"].max()

    if price_min == price_max:
        return {"poc": float(price_min), "vah": float(price_min), "val": float(price_min)}

    # Create price bins
    bins = np.linspace(price_min, price_max, num_bins + 1)
    bin_centers = (bins[:-1] + bins[1:]) / 2
    volume_per_bin = np.zeros(num_bins)

    for _, row in df.iterrows():
        # Distribute each bar's volume evenly across the bars price range
        bar_low = row["Low"]
        bar_high = row["High"]
        bar_vol = row["Volume"]

        # Find bins within the bar's range
        mask = (bin_centers >= bar_low) & (bin_centers <= bar_high)
        count = mask.sum()
        if count > 0:
            volume_per_bin[mask] += bar_vol / count

    # POC = bin with maximum volume
    poc_idx = int(np.argmax(volume_per_bin))
    poc = float(bin_centers[poc_idx])

    # Value Area = 70% of total volume, starting from POC and expanding outward
    total_volume = volume_per_bin.sum()
    target_volume = total_volume * 0.70

    lower_idx = poc_idx
    upper_idx = poc_idx
    va_volume = volume_per_bin[poc_idx]

    while va_volume < target_volume:
        can_go_down = lower_idx > 0
        can_go_up = upper_idx < num_bins - 1

        if not can_go_down and not can_go_up:
            break

        vol_down = volume_per_bin[lower_idx - 1] if can_go_down else -1
        vol_up = volume_per_bin[upper_idx + 1] if can_go_up else -1

        if vol_down >= vol_up:
            lower_idx -= 1
            va_volume += volume_per_bin[lower_idx]
        else:
            upper_idx += 1
            va_volume += volume_per_bin[upper_idx]

    vah = float(bin_centers[upper_idx])
    val = float(bin_centers[lower_idx])

    return {
        "poc": round(poc, 2),
        "vah": round(vah, 2),
        "val": round(val, 2),
        "volume_profile": [
            {"price": round(float(bin_centers[i]), 2), "volume": round(float(volume_per_bin[i]), 0)}
            for i in range(num_bins)
        ],
    }


async def get_volume_profile_for_symbol(symbol: str, period: str = "5d", interval: str = "15m") -> Dict:
    """Fetch OHLCV and compute Volume Profile for a symbol."""
    try:
        loop = asyncio.get_event_loop()
        ticker = yf.Ticker(symbol)
        df = await loop.run_in_executor(
            None,
            lambda: ticker.history(period=period, interval=interval)
        )

        if df.empty:
            return {"symbol": symbol, "poc": 0.0, "vah": 0.0, "val": 0.0, "error": "No data"}

        profile = compute_volume_profile(df)
        profile["symbol"] = symbol
        return profile
    except Exception as e:
        return {"symbol": symbol, "poc": 0.0, "vah": 0.0, "val": 0.0, "error": str(e)}
