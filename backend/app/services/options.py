import math
import numpy as np
import yfinance as yf
from datetime import datetime, timedelta
from app.services.market_data import get_quote

# Risk-free rate in India (approx 6.5%)
R_RATE = 0.065

def norm_cdf(x):
    """Cumulative Distribution Function for Standard Normal Distribution"""
    return (1.0 + math.erf(x / math.sqrt(2.0))) / 2.0

def norm_pdf(x):
    """Probability Density Function for Standard Normal Distribution"""
    return math.exp(-0.5 * x * x) / math.sqrt(2.0 * math.pi)

def calculate_greeks(S, K, T, r, sigma, option_type="CE"):
    """
    Calculate Option Price and Greeks using Black-Scholes formula.
    S: Spot Price
    K: Strike Price
    T: Time to Expiry (in years)
    r: Risk-free rate
    sigma: Volatility (decimal)
    """
    if T <= 0:
        # At expiry
        if option_type == "CE":
            price = max(0.0, S - K)
            delta = 1.0 if S > K else 0.0
        else:
            price = max(0.0, K - S)
            delta = -1.0 if S < K else 0.0
        return price, delta, 0.0, 0.0, 0.0

    # Ensure sigma is positive and non-zero
    sigma = max(0.0001, sigma)

    d1 = (math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)

    if option_type == "CE":
        price = S * norm_cdf(d1) - K * math.exp(-r * T) * norm_cdf(d2)
        delta = norm_cdf(d1)
        # Theta for call
        theta = -(S * norm_pdf(d1) * sigma) / (2 * math.sqrt(T)) - r * K * math.exp(-r * T) * norm_cdf(d2)
    else:
        price = K * math.exp(-r * T) * norm_cdf(-d2) - S * norm_cdf(-d1)
        delta = norm_cdf(d1) - 1.0
        # Theta for put
        theta = -(S * norm_pdf(d1) * sigma) / (2 * math.sqrt(T)) + r * K * math.exp(-r * T) * norm_cdf(-d2)

    # Gamma and Vega are identical for calls and puts
    gamma = norm_pdf(d1) / (S * sigma * math.sqrt(T))
    vega = S * math.sqrt(T) * norm_pdf(d1)

    # Convert Theta to daily decay
    theta_daily = theta / 365.0

    return round(price, 2), round(delta, 3), round(gamma, 5), round(theta_daily, 3), round(vega, 3)

def get_india_vix():
    """Fetch current India VIX level or fallback to 12.0"""
    try:
        ticker = yf.Ticker("^INDIAVIX")
        hist = ticker.history(period="1d")
        if not hist.empty:
            return float(hist['Close'].iloc[-1]) / 100.0
    except Exception as e:
        print(f"Error fetching India VIX: {e}")
    return 0.12  # Fallback 12% IV

async def generate_option_chain(symbol: str):
    """
    Generates a synthetic options chain around spot price.
    Returns: { strikes: [...], pcr: float, max_pain: float, vix: float }
    """
    # 1. Get spot price
    quote = await get_quote(symbol)
    if not quote or "price" not in quote:
        # Fallback spot prices
        fallbacks = {
            "^NSEI": 24230.0,
            "^NSEBANK": 52450.0,
            "RELIANCE.NS": 1290.0,
            "TCS.NS": 3950.0,
            "HDFCBANK.NS": 825.0
        }
        spot = fallbacks.get(symbol, 100.0)
    else:
        spot = quote["price"]

    # 2. Get India VIX (IV)
    vix = get_india_vix()

    # 3. Determine strike step and range
    if "NSEBANK" in symbol:
        strike_step = 100
        num_strikes = 11
        round_spot = round(spot / 100) * 100
    elif "NSEI" in symbol:
        strike_step = 50
        num_strikes = 11
        round_spot = round(spot / 50) * 50
    else:
        # For stocks
        strike_step = 20
        num_strikes = 9
        round_spot = round(spot / 20) * 20

    half_strikes = num_strikes // 2
    strikes = [round_spot + (i - half_strikes) * strike_step for i in range(num_strikes)]

    # Time to expiry (fixed at 5 days to next weekly expiry)
    T = 5.0 / 365.0

    chain = []
    total_call_oi = 0
    total_put_oi = 0

    # 4. Generate calls & puts for each strike
    for K in strikes:
        # Simulated Open Interest (OI) peaking around VAH/VAL boundaries and POC (spot price)
        # Using a bell curve centered at rounded spot price
        dist = abs(K - round_spot) / strike_step
        base_oi = int(100000 * math.exp(-0.5 * dist * dist))
        
        # Calls tend to accumulate higher OI at strikes above spot (resistance writing)
        call_oi = int(base_oi * (1.2 if K >= round_spot else 0.8))
        # Puts tend to accumulate higher OI at strikes below spot (support writing)
        put_oi = int(base_oi * (1.2 if K <= round_spot else 0.8))

        call_volume = int(call_oi * 0.4)
        put_volume = int(put_oi * 0.4)

        total_call_oi += call_oi
        total_put_oi += put_oi

        # Call Greeks & Price
        c_price, c_delta, c_gamma, c_theta, c_vega = calculate_greeks(spot, K, T, R_RATE, vix, "CE")
        # Put Greeks & Price
        p_price, p_delta, p_gamma, p_theta, p_vega = calculate_greeks(spot, K, T, R_RATE, vix, "PE")

        chain.append({
            "strike": K,
            "call": {
                "ltp": c_price,
                "oi": max(100, call_oi),
                "volume": max(50, call_volume),
                "iv": round(vix * 100, 1),
                "delta": c_delta,
                "gamma": c_gamma,
                "theta": c_theta,
                "vega": c_vega
            },
            "put": {
                "ltp": p_price,
                "oi": max(100, put_oi),
                "volume": max(50, put_volume),
                "iv": round(vix * 100, 1),
                "delta": p_delta,
                "gamma": p_gamma,
                "theta": p_theta,
                "vega": p_vega
            }
        })

    # 5. Calculate PCR
    pcr = round(total_put_oi / max(1, total_call_oi), 2)

    # 6. Calculate Max Pain Strike
    # Strike at which option buyers lose the most money (minimum total value of calls and puts at expiry)
    min_pain_loss = float('inf')
    max_pain_strike = round_spot

    for candidate_strike in strikes:
        total_loss = 0
        for K_idx, K in enumerate(strikes):
            c_oi = chain[K_idx]["call"]["oi"]
            p_oi = chain[K_idx]["put"]["oi"]
            
            # Value of call if market expires at candidate_strike
            call_payoff = max(0, candidate_strike - K) * c_oi
            # Value of put if market expires at candidate_strike
            put_payoff = max(0, K - candidate_strike) * p_oi
            
            total_loss += call_payoff + put_payoff
            
        if total_loss < min_pain_loss:
            min_pain_loss = total_loss
            max_pain_strike = candidate_strike

    return {
        "symbol": symbol,
        "spot": spot,
        "vix": round(vix * 100, 2),
        "pcr": pcr,
        "max_pain": max_pain_strike,
        "chain": chain
    }

def calculate_strategy_payoff(spot: float, strategy: str, strikes: list, premiums: list, option_types: list, buy_sells: list):
    """
    Computes the payoff curve at expiration for multi-leg strategies.
    spot: Current Spot Price
    strategy: Name of strategy
    strikes: List of strike prices for each leg
    premiums: List of option premiums paid/received for each leg
    option_types: List of "CE" or "PE" for each leg
    buy_sells: List of "BUY" or "SELL" for each leg
    """
    # Generate range of underlying prices from -15% to +15% of spot
    price_range = np.linspace(spot * 0.85, spot * 1.15, 100)
    payoffs = []

    for price in price_range:
        total_pnl = 0
        for leg in range(len(strikes)):
            strike = strikes[leg]
            premium = premiums[leg]
            opt_type = option_types[leg]
            action = buy_sells[leg]

            # Payoff at expiration
            if opt_type == "CE":
                gross_pnl = max(0.0, price - strike)
            else:
                gross_pnl = max(0.0, strike - price)

            # Net P&L for this leg
            if action == "BUY":
                leg_pnl = gross_pnl - premium
            else:
                # Sell option receives the premium
                leg_pnl = premium - gross_pnl

            total_pnl += leg_pnl

        payoffs.append({
            "price": round(float(price), 2),
            "pnl": round(float(total_pnl), 2)
        })

    return {
        "strategy": strategy,
        "spot": spot,
        "payoffs": payoffs
    }
