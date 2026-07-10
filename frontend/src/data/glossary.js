/**
 * Comprehensive financial glossary data.
 * Each entry has: term, shortDef (1 line), plainEnglish (beginner explanation), category, tags
 */

export const CATEGORIES = [
  'F&O Basics',
  'Option Greeks',
  'Market Indicators',
  'Volume Profile & AMT',
  'Indices & Markets',
  'Order & Trade Terms',
]

export const GLOSSARY = [
  // ─── F&O BASICS ────────────────────────────────────────────────────────────
  {
    term: 'CE (Call Option)',
    shortDef: 'The right to BUY the underlying at a fixed price.',
    plainEnglish:
      'When you buy a CE (Call), you are betting the market will go UP. If Nifty is at 24,000 and you buy a 24,200 CE, you profit if Nifty rises above 24,200 before expiry. Your maximum loss is only the premium you paid.',
    category: 'F&O Basics',
    tags: ['call', 'ce', 'call option', 'buy'],
  },
  {
    term: 'PE (Put Option)',
    shortDef: 'The right to SELL the underlying at a fixed price.',
    plainEnglish:
      'When you buy a PE (Put), you are betting the market will go DOWN. If Nifty is at 24,000 and you buy a 23,800 PE, you profit if Nifty falls below 23,800 before expiry. Your maximum loss is only the premium you paid.',
    category: 'F&O Basics',
    tags: ['put', 'pe', 'put option', 'sell'],
  },
  {
    term: 'Strike Price',
    shortDef: 'The fixed price at which an option can be exercised.',
    plainEnglish:
      'Think of it as a target price. If you buy a 24,000 CE, then 24,000 is your strike price — it\'s the level Nifty needs to cross for your option to have intrinsic value at expiry.',
    category: 'F&O Basics',
    tags: ['strike', 'strike price', 'exercise price'],
  },
  {
    term: 'Premium (LTP)',
    shortDef: 'The price you pay to buy an option contract.',
    plainEnglish:
      'This is the cost of buying the option — like an insurance policy fee. If a 24,200 CE has an LTP (Last Traded Price) of ₹80, you pay ₹80 per unit (times lot size) to own that option. This is your maximum possible loss.',
    category: 'F&O Basics',
    tags: ['premium', 'ltp', 'last traded price', 'price'],
  },
  {
    term: 'LTP',
    shortDef: 'Last Traded Price — the most recent price an option was bought/sold at.',
    plainEnglish:
      'LTP (Last Traded Price) is simply the price at which the last transaction happened for that contract. It\'s the market\'s current "going rate" for that option.',
    category: 'F&O Basics',
    tags: ['ltp', 'last traded price'],
  },
  {
    term: 'Expiry',
    shortDef: 'The date on which an option contract expires and settles.',
    plainEnglish:
      'Every option has an expiry date. Nifty weekly options expire every Thursday. After expiry, the contract ceases to exist. If your prediction was right, you make a profit; if wrong, you lose only the premium you paid.',
    category: 'F&O Basics',
    tags: ['expiry', 'expiration', 'expiry date'],
  },
  {
    term: 'Lot Size',
    shortDef: 'The minimum number of units in one options contract.',
    plainEnglish:
      'You can\'t buy just 1 Nifty option. Options are sold in fixed bundles called lots. Nifty\'s lot size is 75 units. So if the premium is ₹100, you pay ₹100 × 75 = ₹7,500 per lot.',
    category: 'F&O Basics',
    tags: ['lot', 'lot size', 'contract size'],
  },
  {
    term: 'ITM (In The Money)',
    shortDef: 'An option that has intrinsic value right now.',
    plainEnglish:
      'A Call option is ITM when the current market price is ABOVE the strike price. A Put option is ITM when the current price is BELOW the strike. ITM options are more expensive but have a higher probability of expiring with value.',
    category: 'F&O Basics',
    tags: ['itm', 'in the money'],
  },
  {
    term: 'OTM (Out of The Money)',
    shortDef: 'An option that has NO intrinsic value right now.',
    plainEnglish:
      'A Call option is OTM when the market price is BELOW the strike. A Put option is OTM when the market is ABOVE the strike. OTM options are cheaper but riskier — they need a bigger market move to become profitable.',
    category: 'F&O Basics',
    tags: ['otm', 'out of the money'],
  },
  {
    term: 'ATM (At The Money)',
    shortDef: 'An option whose strike price is equal (or closest) to the current market price.',
    plainEnglish:
      'ATM options are the ones closest to where the market is right now. They are most sensitive to market movements and India VIX changes. Traders often buy ATM options for directional bets.',
    category: 'F&O Basics',
    tags: ['atm', 'at the money'],
  },
  {
    term: 'OI (Open Interest)',
    shortDef: 'Total number of active (unsettled) contracts in the market.',
    plainEnglish:
      'OI tells you how many contracts are currently "open" and not yet settled. High OI at a particular strike means many traders are betting on that level. Rising OI with price indicates trend strength; falling OI means traders are exiting positions.',
    category: 'F&O Basics',
    tags: ['oi', 'open interest'],
  },
  {
    term: 'Volume',
    shortDef: 'Number of contracts traded during the current session.',
    plainEnglish:
      'Volume shows how many contracts changed hands today. High volume means that strike or contract is very active. Unlike OI, volume resets to zero at the start of each trading day.',
    category: 'F&O Basics',
    tags: ['volume', 'traded volume'],
  },
  {
    term: 'IV (Implied Volatility)',
    shortDef: 'The market\'s expectation of how much the price will move.',
    plainEnglish:
      'IV tells you how "nervous" the market is. High IV (like during budget day or results season) makes options expensive. Low IV makes options cheap. India VIX is the overall IV of Nifty options. Rising IV = rising option premiums.',
    category: 'F&O Basics',
    tags: ['iv', 'implied volatility', 'volatility'],
  },

  // ─── OPTION GREEKS ─────────────────────────────────────────────────────────
  {
    term: 'Delta (Δ)',
    shortDef: 'How much the option price changes for every ₹1 move in the underlying.',
    plainEnglish:
      'If Delta is 0.5, and Nifty moves up ₹100, your Call option gains ₹50. ATM options have a Delta of ~0.5. Deep ITM options approach Delta of 1 (moves like the stock). Deep OTM options have Delta near 0 (barely moves). Put options have negative Delta.',
    category: 'Option Greeks',
    tags: ['delta', 'Δ', 'greeks'],
  },
  {
    term: 'Gamma (Γ)',
    shortDef: 'The rate of change of Delta — how fast Delta is accelerating.',
    plainEnglish:
      'Gamma tells you how quickly the Delta is changing. High Gamma (found in ATM options near expiry) means your option\'s sensitivity is rapidly changing. It\'s like acceleration vs. speed — Delta is speed, Gamma is acceleration. Risky near expiry!',
    category: 'Option Greeks',
    tags: ['gamma', 'Γ', 'greeks'],
  },
  {
    term: 'Theta (Θ)',
    shortDef: 'Daily time decay — how much value the option loses each day.',
    plainEnglish:
      'Theta is the enemy of option buyers and the best friend of sellers. If Theta is -₹5, your option loses ₹5 in value every single day even if the market doesn\'t move. Closer to expiry = faster decay. This is why holding options over weekends hurts buyers.',
    category: 'Option Greeks',
    tags: ['theta', 'Θ', 'time decay', 'greeks'],
  },
  {
    term: 'Vega (ν)',
    shortDef: 'Sensitivity of the option price to changes in Implied Volatility.',
    plainEnglish:
      'Vega shows how much your option gains/loses for every 1% change in IV. High Vega options are very sensitive to volatility spikes. Buying options before a big event (budget, RBI policy) profits from rising Vega. Selling after the event profits from Vega collapsing.',
    category: 'Option Greeks',
    tags: ['vega', 'ν', 'volatility sensitivity', 'greeks'],
  },

  // ─── MARKET INDICATORS ─────────────────────────────────────────────────────
  {
    term: 'India VIX',
    shortDef: 'Volatility Index — the "fear gauge" of Indian markets.',
    plainEnglish:
      'India VIX measures the expected volatility in Nifty over the next 30 days, derived from options prices. VIX above 20 = high fear, markets nervous. VIX below 12 = calm, low volatility. Rising VIX = options get expensive. Falling VIX = options get cheap.',
    category: 'Market Indicators',
    tags: ['vix', 'india vix', 'fear index', 'volatility index'],
  },
  {
    term: 'PCR (Put-Call Ratio)',
    shortDef: 'Ratio of Put OI to Call OI — a market sentiment indicator.',
    plainEnglish:
      'PCR = Total Put OI ÷ Total Call OI. PCR > 1.2 means more people are buying Puts (bearish bets), which contrarily is often a BULLISH signal (market is oversold). PCR < 0.8 means too many Call buyers — often a BEARISH contrarian signal. PCR near 1 = neutral.',
    category: 'Market Indicators',
    tags: ['pcr', 'put call ratio', 'sentiment'],
  },
  {
    term: 'Max Pain',
    shortDef: 'The strike price at which option buyers collectively lose the most money at expiry.',
    plainEnglish:
      'Max Pain is the strike level where the market would cause the maximum financial loss to all option buyers (both Call and Put buyers). Prices tend to gravitate toward Max Pain near expiry because market makers and large sellers benefit from it. Use it as a potential expiry target zone.',
    category: 'Market Indicators',
    tags: ['max pain', 'pain point', 'expiry target'],
  },
  {
    term: 'Market Cap',
    shortDef: 'Total value of all shares of a company.',
    plainEnglish:
      'Market Cap = Share Price × Total Number of Shares. It tells you the company\'s size. Large-cap companies (₹20,000+ crore) are stable. Mid-cap and small-cap companies are smaller but can grow faster (and fall harder).',
    category: 'Market Indicators',
    tags: ['market cap', 'market capitalization'],
  },
  {
    term: 'Circuit Breaker',
    shortDef: 'A halt on trading when a stock moves too much in one direction.',
    plainEnglish:
      'If a stock or index moves up or down by a set percentage (e.g. 5%, 10%, 20%), trading is automatically paused for a cooling-off period. This prevents panic-driven crashes. Nifty has market-wide circuit breakers at 10%, 15%, and 20%.',
    category: 'Market Indicators',
    tags: ['circuit', 'circuit breaker', 'upper circuit', 'lower circuit'],
  },

  // ─── VOLUME PROFILE & AMT ──────────────────────────────────────────────────
  {
    term: 'POC (Point of Control)',
    shortDef: 'The price level with the highest trading volume.',
    plainEnglish:
      'POC is the price where most trading happened. It\'s the "fairest price" according to the market. Prices tend to return to POC after moving away. If price is above POC, POC acts as strong support. If price falls below POC, it becomes resistance.',
    category: 'Volume Profile & AMT',
    tags: ['poc', 'point of control', 'volume profile'],
  },
  {
    term: 'VAH (Value Area High)',
    shortDef: 'Upper boundary of the range where 70% of trading volume occurred.',
    plainEnglish:
      'The Value Area is the price range where most (70%) of the day\'s trading happened. VAH is the top of this range. When price breaks above VAH and holds, it\'s a bullish signal suggesting the market is accepting higher prices.',
    category: 'Volume Profile & AMT',
    tags: ['vah', 'value area high', 'volume profile', 'value area'],
  },
  {
    term: 'VAL (Value Area Low)',
    shortDef: 'Lower boundary of the range where 70% of trading volume occurred.',
    plainEnglish:
      'VAL is the bottom of the Value Area. When price drops to VAL and bounces, it\'s a bullish signal. If price breaks below VAL and stays there, the market is shifting to a lower value area — a bearish signal. A common strategy is to buy at VAL and sell at VAH.',
    category: 'Volume Profile & AMT',
    tags: ['val', 'value area low', 'volume profile', 'value area'],
  },
  {
    term: 'Value Area',
    shortDef: 'The price range containing 70% of the session\'s trading volume.',
    plainEnglish:
      'The Value Area (VA) is the "comfort zone" of the market — where most buyers and sellers agreed on price. It spans from VAL to VAH with POC in the middle. Price tends to stay inside the Value Area 70% of the time. When it escapes, watch for either rejection back in (mean reversion) or acceptance outside (trend).',
    category: 'Volume Profile & AMT',
    tags: ['value area', 'va', 'volume profile'],
  },
  {
    term: 'AMT (Auction Market Theory)',
    shortDef: 'A framework viewing markets as continuous auctions to find fair value.',
    plainEnglish:
      'AMT treats every trading session as an auction. The market constantly searches for a "fair price" where buyers and sellers are balanced. When price moves away from fair value (POC), it either attracts traders back (balance/range) or new participants push it further (trend). This platform uses AMT rules to generate trade signals.',
    category: 'Volume Profile & AMT',
    tags: ['amt', 'auction market theory', 'market structure'],
  },
  {
    term: 'Volume Profile',
    shortDef: 'A chart showing how much volume traded at each price level.',
    plainEnglish:
      'A Volume Profile is like a horizontal bar chart overlaid on price, showing which price levels attracted the most trading. Instead of time-based volume (total per day), it shows price-based volume. Long bars = high acceptance. Short bars = fast price movement (low interest at that level).',
    category: 'Volume Profile & AMT',
    tags: ['volume profile', 'vp', 'price volume'],
  },

  // ─── INDICES & MARKETS ─────────────────────────────────────────────────────
  {
    term: 'Nifty 50',
    shortDef: 'India\'s benchmark stock index of the top 50 companies on NSE.',
    plainEnglish:
      'Nifty 50 (often just called "Nifty") tracks the performance of the 50 largest and most liquid companies listed on the NSE. It covers 13 sectors. When people say "the market is up 1%," they usually mean Nifty went up 1%.',
    category: 'Indices & Markets',
    tags: ['nifty', 'nifty 50', 'nsei', 'index'],
  },
  {
    term: 'Bank Nifty',
    shortDef: 'Index of the 12 largest banking stocks on NSE.',
    plainEnglish:
      'Bank Nifty tracks the performance of 12 major banks listed on the NSE, including HDFC Bank, ICICI Bank, SBI, and Kotak Bank. It\'s more volatile than Nifty 50 because banking stocks react sharply to RBI decisions and credit events.',
    category: 'Indices & Markets',
    tags: ['bank nifty', 'nsebank', 'banking index', 'nifty bank'],
  },
  {
    term: 'NSE',
    shortDef: 'National Stock Exchange — India\'s largest stock exchange.',
    plainEnglish:
      'NSE (National Stock Exchange) is where Nifty and most F&O (Futures & Options) trading happens in India. It\'s located in Mumbai and handles the highest trading volumes of any exchange in India.',
    category: 'Indices & Markets',
    tags: ['nse', 'national stock exchange'],
  },
  {
    term: 'BSE',
    shortDef: 'Bombay Stock Exchange — Asia\'s oldest stock exchange.',
    plainEnglish:
      'BSE (Bombay Stock Exchange) is the oldest stock exchange in Asia. Its benchmark index is the Sensex (tracking 30 companies). While NSE dominates F&O trading, BSE is significant for cash market trading.',
    category: 'Indices & Markets',
    tags: ['bse', 'bombay stock exchange', 'sensex'],
  },
  {
    term: 'F&O (Futures & Options)',
    shortDef: 'Derivative contracts derived from underlying assets like stocks or indices.',
    plainEnglish:
      'F&O are financial contracts whose value is derived from an underlying asset (like Nifty or a stock). Options give you the RIGHT to buy/sell. Futures OBLIGATE you to buy/sell. F&O is used for hedging (protection) or speculation (profit from price movements).',
    category: 'Indices & Markets',
    tags: ['f&o', 'futures', 'options', 'derivatives'],
  },

  // ─── ORDER & TRADE TERMS ───────────────────────────────────────────────────
  {
    term: 'Stop Loss (SL)',
    shortDef: 'A pre-set price at which you automatically exit to limit losses.',
    plainEnglish:
      'A Stop Loss is a safety net. If you buy Nifty at 24,000 and set a Stop Loss at 23,800, your position automatically exits if price falls to 23,800 — limiting your loss to 200 points. Always use a Stop Loss to protect capital.',
    category: 'Order & Trade Terms',
    tags: ['stop loss', 'sl', 'stoploss'],
  },
  {
    term: 'Target / Take Profit',
    shortDef: 'The price level where you plan to exit to lock in profits.',
    plainEnglish:
      'Your Target is where you plan to sell and book your gains. If you buy at 24,000 and set a target at 24,400, you exit when price hits 24,400 and collect your profit. Setting a target helps avoid greed keeping you in too long.',
    category: 'Order & Trade Terms',
    tags: ['target', 'take profit', 'tp'],
  },
  {
    term: 'Risk-Reward Ratio',
    shortDef: 'The ratio of potential profit to potential loss on a trade.',
    plainEnglish:
      'If you risk ₹1,000 to make ₹3,000, your Risk-Reward ratio is 1:3. Always aim for at least 1:2 — meaning your potential profit should be at least twice your potential loss. This ensures you can be profitable even if you are right only 40% of the time.',
    category: 'Order & Trade Terms',
    tags: ['risk reward', 'rr', 'risk to reward'],
  },
  {
    term: 'Intraday',
    shortDef: 'Trading positions that are opened and closed within the same day.',
    plainEnglish:
      'Intraday means you buy and sell within the same trading day (by 3:20 PM IST). You never hold the position overnight. It requires close monitoring but you avoid overnight risk. Most F&O traders use intraday strategies.',
    category: 'Order & Trade Terms',
    tags: ['intraday', 'day trading', 'same day'],
  },
  {
    term: 'Positional Trade',
    shortDef: 'A trade held for multiple days, weeks, or months.',
    plainEnglish:
      'Unlike intraday, positional traders hold their trades overnight. They rely on longer-term trends. The risk is overnight gaps (price opening very differently the next day). The reward is capturing bigger market moves.',
    category: 'Order & Trade Terms',
    tags: ['positional', 'swing trade', 'overnight'],
  },
  {
    term: 'Hedge',
    shortDef: 'A trade taken to offset potential losses in another position.',
    plainEnglish:
      'Hedging is like insurance. If you hold a portfolio of stocks and are worried about a market crash, you can buy Nifty Put options. If the market falls, your Put option gains value, offsetting your stock losses. It reduces risk but also reduces maximum profit.',
    category: 'Order & Trade Terms',
    tags: ['hedge', 'hedging', 'protection'],
  },
]

// Quick lookup map by term name
export const GLOSSARY_MAP = Object.fromEntries(
  GLOSSARY.map(entry => [entry.term.toLowerCase(), entry])
)

// Search helper
export const searchGlossary = (query) => {
  if (!query) return GLOSSARY
  const q = query.toLowerCase()
  return GLOSSARY.filter(entry =>
    entry.term.toLowerCase().includes(q) ||
    entry.shortDef.toLowerCase().includes(q) ||
    entry.plainEnglish.toLowerCase().includes(q) ||
    entry.tags.some(tag => tag.includes(q))
  )
}
