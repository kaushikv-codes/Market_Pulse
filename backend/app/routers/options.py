from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from app.services.options import generate_option_chain, calculate_strategy_payoff

router = APIRouter()

class OptionLeg(BaseModel):
    strike: float
    premium: float
    option_type: str  # "CE" or "PE"
    buy_sell: str     # "BUY" or "SELL"

class StrategyPayoffRequest(BaseModel):
    spot: float
    strategy: str
    legs: List[OptionLeg]

@router.get("/chain/{symbol:path}")
async def get_chain(symbol: str):
    """
    Get synthetic options chain for a given symbol (index or stock).
    e.g. ^NSEI, ^NSEBANK, RELIANCE.NS
    """
    try:
        data = await generate_option_chain(symbol)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/payoff")
async def get_payoff(request: StrategyPayoffRequest):
    """
    Calculate strategy payoff table for standard/custom option strategies.
    """
    try:
        strikes = [leg.strike for leg in request.legs]
        premiums = [leg.premium for leg in request.legs]
        option_types = [leg.option_type for leg in request.legs]
        buy_sells = [leg.buy_sell for leg in request.legs]
        
        data = calculate_strategy_payoff(
            spot=request.spot,
            strategy=request.strategy,
            strikes=strikes,
            premiums=premiums,
            option_types=option_types,
            buy_sells=buy_sells
        )
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
