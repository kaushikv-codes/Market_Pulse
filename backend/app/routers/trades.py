"""
Trade log router — CRUD operations backed by a JSON file.
Persists trade entries across browser sessions.
"""

import json
import uuid
import os
import aiofiles
from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import Trade, TradeCreate

router = APIRouter()

TRADE_LOG_PATH = os.path.join(os.path.dirname(__file__), "../data/trades.json")


async def _read_trades() -> List[dict]:
    if not os.path.exists(TRADE_LOG_PATH):
        return []
    try:
        async with aiofiles.open(TRADE_LOG_PATH, "r") as f:
            content = await f.read()
            if not content.strip():
                return []
            return json.loads(content)
    except Exception:
        return []


async def _write_trades(trades: List[dict]):
    os.makedirs(os.path.dirname(TRADE_LOG_PATH), exist_ok=True)
    async with aiofiles.open(TRADE_LOG_PATH, "w") as f:
        await f.write(json.dumps(trades, indent=2))


@router.get("/")
async def list_trades():
    """Return all trade log entries."""
    trades = await _read_trades()
    return {"trades": trades, "count": len(trades)}


@router.post("/")
async def add_trade(trade: TradeCreate):
    """Append a new trade to the log."""
    trades = await _read_trades()
    new_trade = {
        "id": str(uuid.uuid4()),
        **trade.model_dump(),
    }
    trades.append(new_trade)
    await _write_trades(trades)
    return new_trade


@router.put("/{trade_id}")
async def update_trade(trade_id: str, trade: TradeCreate):
    """Update an existing trade entry."""
    trades = await _read_trades()
    idx = next((i for i, t in enumerate(trades) if t["id"] == trade_id), None)
    if idx is None:
        raise HTTPException(status_code=404, detail="Trade not found")
    trades[idx] = {"id": trade_id, **trade.model_dump()}
    await _write_trades(trades)
    return trades[idx]


@router.delete("/{trade_id}")
async def delete_trade(trade_id: str):
    """Remove a trade from the log."""
    trades = await _read_trades()
    original_len = len(trades)
    trades = [t for t in trades if t["id"] != trade_id]
    if len(trades) == original_len:
        raise HTTPException(status_code=404, detail="Trade not found")
    await _write_trades(trades)
    return {"deleted": trade_id}
