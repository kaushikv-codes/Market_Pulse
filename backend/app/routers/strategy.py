from fastapi import APIRouter, HTTPException
from app.services.strategy import get_live_strategies

router = APIRouter()


@router.get("/live")
async def live_strategies():
    """
    Returns live, data-driven strategy recommendations for:
    - F&O Options (based on India VIX regime + Nifty AMT direction)
    - Stock setups (from AMT signals for top instruments)
    - Risk management rules (tied to current VIX level)
    """
    try:
        data = await get_live_strategies()
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
