from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class Direction(str, Enum):
    BULLISH = "Bullish"
    BEARISH = "Bearish"
    NEUTRAL = "Neutral"


class StockQuote(BaseModel):
    symbol: str
    name: str
    price: float
    change: float
    change_pct: float
    volume: int
    high: float
    low: float
    open: float
    prev_close: float
    exchange: str = "NSE"


class Candle(BaseModel):
    timestamp: int  # Unix ms
    open: float
    high: float
    low: float
    close: float
    volume: float


class VolumeProfile(BaseModel):
    symbol: str
    poc: float       # Point of Control
    vah: float       # Value Area High
    val: float       # Value Area Low
    value_area_pct: float = 70.0


class AMTSignal(BaseModel):
    symbol: str
    direction: Direction
    confidence: int     # 0-100
    reason: str         # Plain English AMT explanation
    key_level: float    # Key price level to watch
    predicted_range_high: float
    predicted_range_low: float
    session_date: str


class SectorData(BaseModel):
    name: str
    symbol: str
    change_pct: float
    momentum_score: float   # 0-100
    label: str              # "Likely to Trend" | "Reversal Risk" | "Balanced"
    color_intensity: str    # CSS class suffix


class Trade(BaseModel):
    id: str
    date: str
    instrument: str
    entry: float
    stop: float
    target: float
    result: Optional[str] = None  # "Win" | "Loss" | "Open"
    pnl: Optional[float] = None
    notes: Optional[str] = None


class TradeCreate(BaseModel):
    date: str
    instrument: str
    entry: float
    stop: float
    target: float
    result: Optional[str] = None
    pnl: Optional[float] = None
    notes: Optional[str] = None


class GainerLoser(BaseModel):
    symbol: str
    name: str
    price: float
    change_pct: float
    volume: int
    exchange: str
