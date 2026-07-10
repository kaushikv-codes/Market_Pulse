from fastapi import APIRouter, HTTPException, Path
from app.services.next_day import get_next_day_prediction, SUPPORTED_INSTRUMENTS

router = APIRouter()


@router.get("/instruments")
async def list_instruments():
    """List all supported instruments for next-day prediction."""
    return [
        {"symbol": sym, "label": meta["label"], "type": meta["type"]}
        for sym, meta in SUPPORTED_INSTRUMENTS.items()
    ]


@router.get("/{symbol:path}")
async def next_day_prediction(symbol: str):
    """
    Returns full AMT-based next-day intraday prediction for the given symbol.

    Includes:
    - Opening scenario classification (7 types)
    - Directional bias + confidence score
    - Prior Day key levels (PDH, PDL, POC, VAH, VAL)
    - Entry / Stop / Target zones (ranges, not single prices)
    - Intraday price path (8 time points: 9:15 AM → 3:30 PM)
    - Option strategy recommendation
    - Session-by-session trading notes

    Confidence < 45%: Returns no_trade=True — "Wait for clarity" warning.
    """
    try:
        data = await get_next_day_prediction(symbol)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")
