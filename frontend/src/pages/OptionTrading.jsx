import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Layers, RefreshCw, AlertTriangle, ShieldCheck, 
  ChevronDown, Plus, Trash2, TrendingUp, TrendingDown,
  Info, Sparkles, Calculator
} from 'lucide-react'
import GlassCard from '../components/GlassCard'
import TermTooltip from '../components/TermTooltip'
import { getOptionChain, getStrategyPayoff } from '../services/api'

const INSTRUMENTS = [
  { label: 'Nifty 50', symbol: '^NSEI' },
  { label: 'Bank Nifty', symbol: '^NSEBANK' },
  { label: 'Reliance', symbol: 'RELIANCE.NS' },
  { label: 'TCS', symbol: 'TCS.NS' },
  { label: 'HDFC Bank', symbol: 'HDFCBANK.NS' },
]

export default function OptionTrading() {
  const [selectedAsset, setSelectedAsset] = useState(INSTRUMENTS[0])
  const [chainData, setChainData] = useState(null)
  const [loadingChain, setLoadingChain] = useState(true)
  const [errorChain, setErrorChain] = useState(null)
  
  // Strategy Builder State
  const [selectedStrategy, setSelectedStrategy] = useState('Custom')
  const [legs, setLegs] = useState([])
  const [payoffData, setPayoffData] = useState(null)
  const [loadingPayoff, setLoadingPayoff] = useState(false)
  const [payoffError, setPayoffError] = useState(null)

  // SVG Payoff Chart Hover State
  const [hoverIndex, setHoverIndex] = useState(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })
  const svgRef = useRef(null)

  // Fetch Option Chain
  const fetchChain = async (showLoader = true) => {
    if (showLoader) setLoadingChain(true)
    setErrorChain(null)
    try {
      const res = await getOptionChain(selectedAsset.symbol)
      setChainData(res.data)
      
      // If legs are empty and this is the first load, setup default strategy
      if (legs.length === 0 && res.data) {
        setupDefaultLegs(res.data)
      }
    } catch (err) {
      console.error(err)
      setErrorChain('Failed to fetch option chain. Make sure backend is running.')
    } finally {
      if (showLoader) setLoadingChain(false)
    }
  }

  // Load option chain on mount and when selected asset changes
  useEffect(() => {
    setLegs([])
    setPayoffData(null)
    fetchChain(true)
    
    // Set up polling interval every 20 seconds
    const interval = setInterval(() => {
      fetchChain(false)
    }, 20000)
    return () => clearInterval(interval)
  }, [selectedAsset])

  // Recalculate strategy payoff when legs change
  useEffect(() => {
    if (legs.length > 0 && chainData?.spot) {
      calculatePayoff()
    } else {
      setPayoffData(null)
    }
  }, [legs])

  const setupDefaultLegs = (data) => {
    const spot = data.spot
    // Find ATM strike
    const strikes = data.chain.map(s => s.strike)
    const atmStrike = strikes.reduce((prev, curr) => 
      Math.abs(curr - spot) < Math.abs(prev - spot) ? curr : prev
    )
    
    // Default strategy: Long Call
    const atmStrikeData = data.chain.find(s => s.strike === atmStrike)
    const premium = atmStrikeData ? atmStrikeData.call.ltp : 100
    
    setLegs([
      {
        strike: atmStrike,
        premium: premium,
        option_type: 'CE',
        buy_sell: 'BUY'
      }
    ])
    setSelectedStrategy('Long Call')
  }

  // Update legs based on strategy selection
  const handleStrategyChange = (strat) => {
    setSelectedStrategy(strat)
    if (!chainData) return
    
    const spot = chainData.spot
    const strikes = chainData.chain.map(s => s.strike)
    const atmStrike = strikes.reduce((prev, curr) => 
      Math.abs(curr - spot) < Math.abs(prev - spot) ? curr : prev
    )
    const atmIndex = chainData.chain.findIndex(s => s.strike === atmStrike)

    let newLegs = []

    switch (strat) {
      case 'Long Call':
        newLegs = [
          { strike: atmStrike, premium: chainData.chain[atmIndex].call.ltp, option_type: 'CE', buy_sell: 'BUY' }
        ]
        break
      case 'Long Put':
        newLegs = [
          { strike: atmStrike, premium: chainData.chain[atmIndex].put.ltp, option_type: 'PE', buy_sell: 'BUY' }
        ]
        break
      case 'Bull Call Spread': {
        const itmStrikeIdx = Math.max(0, atmIndex - 1)
        const otmStrikeIdx = Math.min(chainData.chain.length - 1, atmIndex + 1)
        newLegs = [
          { strike: chainData.chain[itmStrikeIdx].strike, premium: chainData.chain[itmStrikeIdx].call.ltp, option_type: 'CE', buy_sell: 'BUY' },
          { strike: chainData.chain[otmStrikeIdx].strike, premium: chainData.chain[otmStrikeIdx].call.ltp, option_type: 'CE', buy_sell: 'SELL' }
        ]
        break
      }
      case 'Bear Put Spread': {
        const itmStrikeIdx = Math.min(chainData.chain.length - 1, atmIndex + 1)
        const otmStrikeIdx = Math.max(0, atmIndex - 1)
        newLegs = [
          { strike: chainData.chain[itmStrikeIdx].strike, premium: chainData.chain[itmStrikeIdx].put.ltp, option_type: 'PE', buy_sell: 'BUY' },
          { strike: chainData.chain[otmStrikeIdx].strike, premium: chainData.chain[otmStrikeIdx].put.ltp, option_type: 'PE', buy_sell: 'SELL' }
        ]
        break
      }
      case 'Long Straddle':
        newLegs = [
          { strike: atmStrike, premium: chainData.chain[atmIndex].call.ltp, option_type: 'CE', buy_sell: 'BUY' },
          { strike: atmStrike, premium: chainData.chain[atmIndex].put.ltp, option_type: 'PE', buy_sell: 'BUY' }
        ]
        break
      case 'Short Straddle':
        newLegs = [
          { strike: atmStrike, premium: chainData.chain[atmIndex].call.ltp, option_type: 'CE', buy_sell: 'SELL' },
          { strike: atmStrike, premium: chainData.chain[atmIndex].put.ltp, option_type: 'PE', buy_sell: 'SELL' }
        ]
        break
      case 'Long Strangle': {
        const otmCallIdx = Math.min(chainData.chain.length - 1, atmIndex + 1)
        const otmPutIdx = Math.max(0, atmIndex - 1)
        newLegs = [
          { strike: chainData.chain[otmCallIdx].strike, premium: chainData.chain[otmCallIdx].call.ltp, option_type: 'CE', buy_sell: 'BUY' },
          { strike: chainData.chain[otmPutIdx].strike, premium: chainData.chain[otmPutIdx].put.ltp, option_type: 'PE', buy_sell: 'BUY' }
        ]
        break
      }
      case 'Custom':
      default:
        // Keep current legs but change name to Custom
        return
    }
    setLegs(newLegs)
  }

  const addLegToStrategy = (strike, optionType, premium) => {
    if (legs.length >= 4) {
      alert("A strategy can have at most 4 legs.")
      return
    }
    setSelectedStrategy('Custom')
    setLegs(prev => [
      ...prev,
      { strike, premium, option_type: optionType, buy_sell: 'BUY' }
    ])
  }

  const updateLeg = (index, key, value) => {
    setSelectedStrategy('Custom')
    setLegs(prev => prev.map((leg, idx) => {
      if (idx !== index) return leg
      let updatedLeg = { ...leg, [key]: value }
      
      // If type or strike changed, update the default premium from the chain
      if (chainData && (key === 'strike' || key === 'option_type')) {
        const targetStrike = key === 'strike' ? parseFloat(value) : leg.strike
        const targetType = key === 'option_type' ? value : leg.option_type
        const strikeInfo = chainData.chain.find(s => s.strike === targetStrike)
        if (strikeInfo) {
          updatedLeg.premium = targetType === 'CE' ? strikeInfo.call.ltp : strikeInfo.put.ltp
        }
      }
      return updatedLeg
    }))
  }

  const removeLeg = (index) => {
    setSelectedStrategy('Custom')
    setLegs(prev => prev.filter((_, idx) => idx !== index))
  }

  // Calculate Payoff API
  const calculatePayoff = async () => {
    if (!chainData) return
    setLoadingPayoff(true)
    setPayoffError(null)
    try {
      const payload = {
        spot: chainData.spot,
        strategy: selectedStrategy,
        legs: legs.map(l => ({
          strike: parseFloat(l.strike),
          premium: parseFloat(l.premium),
          option_type: l.option_type,
          buy_sell: l.buy_sell
        }))
      }
      const res = await getStrategyPayoff(payload)
      setPayoffData(res.data)
    } catch (err) {
      console.error(err)
      setPayoffError('Failed to calculate payoff.')
    } finally {
      setLoadingPayoff(false)
    }
  }

  // Helper formatting functions
  const formatPriceVal = (v) => v ? `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'
  const formatPnl = (v) => {
    const sign = v >= 0 ? '+' : ''
    return `${sign}₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  // Render SVG Payoff Path & Attributes
  const renderSvgPayoff = () => {
    if (!payoffData || !payoffData.payoffs || payoffData.payoffs.length === 0) return null

    const width = 600
    const height = 280
    const padding = 40

    const prices = payoffData.payoffs.map(p => p.price)
    const pnls = payoffData.payoffs.map(p => p.pnl)

    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)
    const minPnl = Math.min(...pnls, -100)  // Ensure some space below zero
    const maxPnl = Math.max(...pnls, 100)   // Ensure some space above zero

    // Scale helpers
    const scaleX = (price) => padding + ((price - minPrice) / (maxPrice - minPrice)) * (width - 2 * padding)
    const scaleY = (pnl) => {
      // Invert Y scale: maxPnl at top (padding), minPnl at bottom (height - padding)
      return height - padding - ((pnl - minPnl) / (maxPnl - minPnl)) * (height - 2 * padding)
    }

    // Points for lines
    const points = payoffData.payoffs.map(p => ({
      x: scaleX(p.price),
      y: scaleY(p.pnl),
      price: p.price,
      pnl: p.pnl
    }))

    // Generate Path D attribute
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

    // Build shade paths for green profit area and red loss area
    const zeroY = scaleY(0)
    
    // Profit polygon path (above zero)
    // Loss polygon path (below zero)
    // For simplicity, we can draw the filled area using points bounded by the zero line
    let profitPath = ""
    let lossPath = ""

    if (points.length > 0) {
      // Build a polygon for profit area: start at first point zero, follow curve, end at last point zero
      // Let's split points into segments or simply draw standard polygons
      const startX = points[0].x
      const endX = points[points.length - 1].x

      profitPath = `M ${startX} ${zeroY} `
      points.forEach(p => {
        const yVal = p.y < zeroY ? p.y : zeroY // Crop to above zero line (which is smaller Y in SVG coordinates)
        profitPath += `L ${p.x} ${yVal} `
      })
      profitPath += `L ${endX} ${zeroY} Z`

      lossPath = `M ${startX} ${zeroY} `
      points.forEach(p => {
        const yVal = p.y > zeroY ? p.y : zeroY // Crop to below zero line (larger Y in SVG coordinates)
        lossPath += `L ${p.x} ${yVal} `
      })
      lossPath += `L ${endX} ${zeroY} Z`
    }

    // Grid / Zero axes
    const axisY = zeroY
    const spotX = scaleX(chainData.spot)

    // Handle mouse move on SVG for tooltip
    const handleMouseMove = (e) => {
      if (!svgRef.current) return
      const rect = svgRef.current.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      
      // Map mouseX to closest price point
      const xPct = (mouseX - padding) / (width - 2 * padding)
      const targetPrice = minPrice + xPct * (maxPrice - minPrice)
      
      // Find closest index
      let closestIdx = 0
      let closestDiff = Infinity
      points.forEach((p, idx) => {
        const diff = Math.abs(p.price - targetPrice)
        if (diff < closestDiff) {
          closestDiff = diff
          closestIdx = idx
        }
      })

      setHoverIndex(closestIdx)
      setTooltipPos({ x: points[closestIdx].x, y: points[closestIdx].y })
    }

    const handleMouseLeave = () => {
      setHoverIndex(null)
    }

    // Key metrics calculations
    const netPremium = legs.reduce((acc, l) => {
      const prem = parseFloat(l.premium) || 0
      return acc + (l.buy_sell === 'BUY' ? -prem : prem)
    }, 0)

    const finalMaxLoss = minPnl >= -999999 ? Math.min(...pnls) : -Infinity
    const finalMaxProfit = maxPnl <= 999999 ? Math.max(...pnls) : Infinity

    // Find break-even points: where payoff crosses zero
    const breakEvens = []
    for (let i = 0; i < payoffData.payoffs.length - 1; i++) {
      const p1 = payoffData.payoffs[i]
      const p2 = payoffData.payoffs[i+1]
      if ((p1.pnl <= 0 && p2.pnl > 0) || (p1.pnl >= 0 && p2.pnl < 0)) {
        // Linear interpolation
        const fraction = -p1.pnl / (p2.pnl - p1.pnl)
        const breakEvenPrice = p1.price + fraction * (p2.price - p1.price)
        breakEvens.push(Math.round(breakEvenPrice))
      }
    }

    return (
      <div className="space-y-6">
        {/* Strategy stats overlay */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-lg">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Net Cost / Credit</span>
            <span className={`text-sm font-bold font-mono ${netPremium >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {netPremium >= 0 ? `Credit: +₹${netPremium.toFixed(2)}` : `Debit: -₹${Math.abs(netPremium).toFixed(2)}`}
            </span>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-lg">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Max Profit</span>
            <span className={`text-sm font-bold font-mono ${finalMaxProfit > 100000 ? 'text-emerald-400' : finalMaxProfit > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
              {finalMaxProfit > 100000 ? 'Unlimited' : finalMaxProfit <= 0 ? '₹0.00' : `₹${finalMaxProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            </span>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-lg">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Max Loss</span>
            <span className={`text-sm font-bold font-mono ${finalMaxLoss < -100000 ? 'text-red-400' : 'text-red-400'}`}>
              {finalMaxLoss < -100000 ? 'Unlimited' : `₹${Math.abs(finalMaxLoss).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
            </span>
          </div>
          <div className="bg-white/[0.02] border border-white/[0.04] p-3 rounded-lg">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-1">Break-Evens</span>
            <span className="text-sm font-bold font-mono text-slate-300">
              {breakEvens.length > 0 ? breakEvens.map(b => `₹${b}`).join(', ') : 'None'}
            </span>
          </div>
        </div>

        {/* SVG Wrapper */}
        <div className="relative bg-white/[0.01] border border-white/[0.04] rounded-lg p-2 select-none overflow-hidden">
          <svg 
            ref={svgRef}
            width="100%" 
            height={height} 
            viewBox={`0 0 ${width} ${height}`}
            className="cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* Gradients */}
            <defs>
              <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.0" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.2" />
              </linearGradient>
            </defs>

            {/* Zero Axis */}
            <line 
              x1={padding} 
              y1={axisY} 
              x2={width - padding} 
              y2={axisY} 
              stroke="rgba(255, 255, 255, 0.1)" 
              strokeWidth="1.5" 
              strokeDasharray="4"
            />

            {/* Spot Price Line */}
            <line 
              x1={spotX} 
              y1={padding} 
              x2={spotX} 
              y2={height - padding} 
              stroke="rgba(245, 166, 35, 0.4)" 
              strokeWidth="1.5" 
              strokeDasharray="2"
            />
            <text 
              x={spotX + 5} 
              y={padding + 15} 
              fill="#F5A623" 
              fontSize="10" 
              fontWeight="600"
              className="opacity-70"
            >
              Spot (₹{chainData.spot.toFixed(0)})
            </text>

            {/* Area Fills */}
            <path d={profitPath} fill="url(#profitGrad)" />
            <path d={lossPath} fill="url(#lossGrad)" />

            {/* Main Payoff Curve */}
            <path 
              d={pathD} 
              fill="none" 
              stroke="#F5A623" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />

            {/* Boundary Strike Markers (small circles for strikes) */}
            {legs.map((leg, idx) => {
              const legX = scaleX(leg.strike)
              // Ensure leg strike is within bounds
              if (legX >= padding && legX <= width - padding) {
                return (
                  <g key={idx}>
                    <line 
                      x1={legX} 
                      y1={padding} 
                      x2={legX} 
                      y2={height - padding} 
                      stroke="rgba(255,255,255,0.05)" 
                      strokeWidth="1"
                    />
                    <circle 
                      cx={legX} 
                      cy={scaleY(payoffData.payoffs.find(p => Math.abs(p.price - leg.strike) < 50)?.pnl || 0)} 
                      r="4" 
                      fill="#F5A623"
                    />
                  </g>
                )
              }
              return null
            })}

            {/* X-axis labels */}
            <text x={padding} y={height - 15} fill="#64748b" fontSize="9" textAnchor="middle">₹{Math.round(minPrice)}</text>
            <text x={width/2} y={height - 15} fill="#64748b" fontSize="9" textAnchor="middle">₹{Math.round((minPrice+maxPrice)/2)}</text>
            <text x={width - padding} y={height - 15} fill="#64748b" fontSize="9" textAnchor="middle">₹{Math.round(maxPrice)}</text>

            {/* Hover Tooltip/Guideline inside SVG */}
            {hoverIndex !== null && points[hoverIndex] && (
              <g>
                <line 
                  x1={points[hoverIndex].x} 
                  y1={padding} 
                  x2={points[hoverIndex].x} 
                  y2={height - padding} 
                  stroke="rgba(255, 255, 255, 0.2)" 
                  strokeWidth="1"
                />
                <circle 
                  cx={points[hoverIndex].x} 
                  cy={points[hoverIndex].y} 
                  r="6" 
                  fill="#ffffff" 
                  stroke="#F5A623" 
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>

          {/* Interactive Tooltip Card */}
          {hoverIndex !== null && points[hoverIndex] && (
            <div 
              className="absolute pointer-events-none bg-[#0D0D15]/95 border border-white/[0.08] p-3 rounded-lg shadow-xl text-xs flex flex-col gap-1 z-10 transition-all duration-75"
              style={{
                left: `${Math.min(width - 160, Math.max(20, tooltipPos.x - 70))}px`,
                top: `${Math.min(height - 90, Math.max(10, tooltipPos.y - 85))}px`,
              }}
            >
              <div className="text-slate-500 font-mono">Price: <span className="text-slate-200 font-bold">₹{points[hoverIndex].price.toFixed(1)}</span></div>
              <div className="text-slate-500 font-mono">P&L: <span className={`font-bold ${points[hoverIndex].pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{formatPnl(points[hoverIndex].pnl)}</span></div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Layers className="text-amber-400" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">Live Option Chain Simulator</h1>
            <p className="text-xs text-slate-500">Side-by-side calls/puts, real-time Greeks (Black-Scholes), and strategy payoff curve</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          {/* Asset Selector */}
          <div className="relative">
            <select
              value={selectedAsset.symbol}
              onChange={(e) => {
                const ast = INSTRUMENTS.find(i => i.symbol === e.target.value)
                setSelectedAsset(ast)
              }}
              className="appearance-none bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.15] text-slate-200 text-xs rounded-lg pl-3 pr-8 py-2 cursor-pointer transition-colors focus:outline-none"
            >
              {INSTRUMENTS.map((ins) => (
                <option key={ins.symbol} value={ins.symbol} className="bg-[#0A0A0F]">
                  {ins.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-3 text-slate-500 pointer-events-none" />
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => fetchChain(true)}
            className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.12] text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1.5 text-xs"
            title="Refresh Option Chain"
          >
            <RefreshCw size={14} className={loadingChain ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Summary Bar */}
      {chainData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard className="p-4 flex flex-col justify-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">Underlying Spot</span>
            <div className="text-lg font-bold font-mono text-slate-200 flex items-center gap-1.5">
              {formatPriceVal(chainData.spot)}
            </div>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col justify-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
              <TermTooltip term="India VIX" showIcon={true}>India VIX (IV)</TermTooltip>
            </span>
            <div className="text-lg font-bold font-mono text-slate-200">
              {chainData.vix}%
            </div>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col justify-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
              <TermTooltip term="PCR (Put-Call Ratio)" showIcon={true}>Put-Call Ratio (PCR)</TermTooltip>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold font-mono text-slate-200">{chainData.pcr}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                chainData.pcr > 1.1 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : chainData.pcr < 0.8
                    ? 'bg-red-500/10 border-red-500/20 text-red-400'
                    : 'bg-slate-500/10 border-slate-500/20 text-slate-400'
              }`}>
                {chainData.pcr > 1.1 ? 'Bullish Sentiment' : chainData.pcr < 0.8 ? 'Bearish Sentiment' : 'Neutral'}
              </span>
            </div>
          </GlassCard>

          <GlassCard className="p-4 flex flex-col justify-center">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1 block">
              <TermTooltip term="Max Pain" showIcon={true}>Max Pain Strike</TermTooltip>
            </span>
            <div className="text-lg font-bold font-mono text-amber-400">
              ₹{chainData.max_pain.toLocaleString('en-IN')}
            </div>
          </GlassCard>
        </div>
      )}

      {/* Main Grid: Option Chain & Strategy Builder */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left/Middle Column: Option Chain Table */}
        <div className="xl:col-span-2 space-y-4">
          <GlassCard className="overflow-hidden border-white/[0.04]">
            <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-200">Side-by-Side Option Chain (CE / PE)</h2>
              <span className="text-[10px] text-slate-500 font-mono bg-white/[0.02] border border-white/[0.06] px-2 py-0.5 rounded">
                Weekly Expiry · Black-Scholes Model
              </span>
            </div>

            {loadingChain && !chainData ? (
              <div className="h-96 flex flex-col items-center justify-center gap-3">
                <RefreshCw size={24} className="animate-spin text-amber-400" />
                <span className="text-xs text-slate-500">Simulating options chain & Greeks...</span>
              </div>
            ) : errorChain ? (
              <div className="h-96 flex flex-col items-center justify-center gap-2 p-6 text-center">
                <AlertTriangle size={32} className="text-red-500/80 mb-2" />
                <span className="text-sm text-slate-300 font-semibold">{errorChain}</span>
                <span className="text-xs text-slate-500 max-w-sm">Make sure you ran the backend server using the standard environment.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse select-none">
                  <thead>
                    <tr className="border-b border-white/[0.06] bg-white/[0.01] text-[10px] text-slate-500 font-semibold uppercase tracking-wider font-mono">
                      <th className="py-2.5 px-3 text-center border-r border-white/[0.04]" colSpan="5">Calls (CE)</th>
                      <th className="py-2.5 px-4 text-center border-r border-white/[0.04]">Strike</th>
                      <th className="py-2.5 px-3 text-center" colSpan="5">Puts (PE)</th>
                    </tr>
                    <tr className="border-b border-white/[0.04] bg-white/[0.005] text-[9px] text-slate-400 font-semibold font-mono">
                      {/* CE headers */}
                      <th className="py-2 px-2 text-right"><TermTooltip term="OI (Open Interest)" showIcon={false}>OI</TermTooltip></th>
                      <th className="py-2 px-2 text-right">Vol</th>
                      <th className="py-2 px-2 text-right text-slate-500"><TermTooltip term="Delta (Δ)" showIcon={false}>Δ</TermTooltip></th>
                      <th className="py-2 px-2 text-right text-slate-500"><TermTooltip term="Theta (Θ)" showIcon={false}>Θ</TermTooltip></th>
                      <th className="py-2 px-3 text-right text-amber-400 border-r border-white/[0.04]"><TermTooltip term="LTP" showIcon={false}>LTP</TermTooltip></th>
                      
                      {/* Strike */}
                      <th className="py-2 px-4 text-center text-slate-200 bg-white/[0.02] border-r border-white/[0.04]"><TermTooltip term="Strike Price" showIcon={false}>Strike</TermTooltip></th>
                      
                      {/* PE headers */}
                      <th className="py-2 px-3 text-left text-amber-400"><TermTooltip term="LTP" showIcon={false}>LTP</TermTooltip></th>
                      <th className="py-2 px-2 text-left text-slate-500"><TermTooltip term="Theta (Θ)" showIcon={false}>Θ</TermTooltip></th>
                      <th className="py-2 px-2 text-left text-slate-500"><TermTooltip term="Delta (Δ)" showIcon={false}>Δ</TermTooltip></th>
                      <th className="py-2 px-2 text-left">Vol</th>
                      <th className="py-2 px-2 text-left"><TermTooltip term="OI (Open Interest)" showIcon={false}>OI</TermTooltip></th>
                    </tr>
                  </thead>
                  <tbody className="text-[11px] font-mono">
                    {chainData.chain.map((row, idx) => {
                      const spot = chainData.spot
                      const isCeItm = row.strike < spot
                      const isPeItm = row.strike > spot

                      return (
                        <tr 
                          key={idx} 
                          className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors group"
                        >
                          {/* CE Option details */}
                          <td className={`py-1.5 px-2 text-right text-slate-500 ${isCeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.call.oi.toLocaleString()}
                          </td>
                          <td className={`py-1.5 px-2 text-right text-slate-500 ${isCeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.call.volume.toLocaleString()}
                          </td>
                          <td className={`py-1.5 px-2 text-right text-slate-400 ${isCeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.call.delta.toFixed(2)}
                          </td>
                          <td className={`py-1.5 px-2 text-right text-slate-400 ${isCeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.call.theta.toFixed(2)}
                          </td>
                          
                          {/* CE LTP Button */}
                          <td className={`py-1.5 px-3 text-right text-amber-400 font-bold border-r border-white/[0.04] ${isCeItm ? 'bg-amber-400/[0.05]' : ''}`}>
                            <button
                              onClick={() => addLegToStrategy(row.strike, 'CE', row.call.ltp)}
                              className="px-1.5 py-0.5 rounded hover:bg-amber-500 hover:text-slate-900 border border-transparent hover:border-amber-400/20 transition-all font-bold"
                              title="Click to add CE to Builder"
                            >
                              {row.call.ltp.toFixed(2)}
                            </button>
                          </td>

                          {/* Strike Price */}
                          <td className="py-1.5 px-4 text-center font-bold text-slate-200 bg-white/[0.02] border-r border-white/[0.04] font-sans">
                            {row.strike}
                          </td>

                          {/* PE LTP Button */}
                          <td className={`py-1.5 px-3 text-left text-amber-400 font-bold ${isPeItm ? 'bg-amber-400/[0.05]' : ''}`}>
                            <button
                              onClick={() => addLegToStrategy(row.strike, 'PE', row.put.ltp)}
                              className="px-1.5 py-0.5 rounded hover:bg-amber-500 hover:text-slate-900 border border-transparent hover:border-amber-400/20 transition-all font-bold"
                              title="Click to add PE to Builder"
                            >
                              {row.put.ltp.toFixed(2)}
                            </button>
                          </td>

                          {/* PE Option details */}
                          <td className={`py-1.5 px-2 text-left text-slate-400 ${isPeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.put.theta.toFixed(2)}
                          </td>
                          <td className={`py-1.5 px-2 text-left text-slate-400 ${isPeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.put.delta.toFixed(2)}
                          </td>
                          <td className={`py-1.5 px-2 text-left text-slate-500 ${isPeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.put.volume.toLocaleString()}
                          </td>
                          <td className={`py-1.5 px-2 text-left text-slate-500 ${isPeItm ? 'bg-amber-400/[0.02]' : ''}`}>
                            {row.put.oi.toLocaleString()}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            
            <div className="bg-white/[0.01] px-5 py-3 border-t border-white/[0.04] text-[10px] text-slate-500 flex items-center gap-1.5">
              <Info size={11} className="text-amber-500" />
              <span>Hint: Click on any CE or PE LTP cell to automatically load it as a strategy leg. High volume strikes map to volume profile POC.</span>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Strategy Builder & SVG Payoff Chart */}
        <div className="space-y-6">
          <GlassCard className="p-5 border-white/[0.04]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <Calculator className="text-amber-400" size={16} />
                <h2 className="text-sm font-semibold text-slate-200">Payoff Strategy Builder</h2>
              </div>
              
              {/* Predefined Strategy Dropdown */}
              <div className="relative">
                <select
                  value={selectedStrategy}
                  onChange={(e) => handleStrategyChange(e.target.value)}
                  className="appearance-none bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.15] text-slate-300 text-xs rounded pl-2.5 pr-6 py-1 cursor-pointer focus:outline-none transition-colors"
                >
                  <option value="Custom" className="bg-[#0A0A0F]">Custom / Clear</option>
                  <option value="Long Call" className="bg-[#0A0A0F]">Long Call (CE)</option>
                  <option value="Long Put" className="bg-[#0A0A0F]">Long Put (PE)</option>
                  <option value="Bull Call Spread" className="bg-[#0A0A0F]">Bull Call Spread</option>
                  <option value="Bear Put Spread" className="bg-[#0A0A0F]">Bear Put Spread</option>
                  <option value="Long Straddle" className="bg-[#0A0A0F]">Long Straddle</option>
                  <option value="Short Straddle" className="bg-[#0A0A0F]">Short Straddle</option>
                  <option value="Long Strangle" className="bg-[#0A0A0F]">Long Strangle</option>
                </select>
                <ChevronDown size={10} className="absolute right-2 top-2.5 text-slate-500 pointer-events-none" />
              </div>
            </div>

            {/* Strategy Legs List */}
            <div className="space-y-3 mb-5 max-h-72 overflow-y-auto pr-1">
              {legs.length === 0 ? (
                <div className="py-8 text-center bg-white/[0.01] border border-dashed border-white/[0.06] rounded-lg">
                  <span className="text-xs text-slate-500 block mb-1">No active legs in strategy.</span>
                  <button 
                    onClick={() => {
                      if (chainData) {
                        setupDefaultLegs(chainData)
                      }
                    }}
                    className="text-[10px] text-amber-400 hover:underline"
                  >
                    Load Default Strategy
                  </button>
                </div>
              ) : (
                legs.map((leg, index) => (
                  <div 
                    key={index}
                    className="bg-white/[0.02] border border-white/[0.05] p-3 rounded-lg flex items-center justify-between gap-2.5 text-xs relative group"
                  >
                    {/* Action Selector */}
                    <div className="flex flex-col gap-1 w-16">
                      <label className="text-[9px] text-slate-500 uppercase tracking-wider">Action</label>
                      <select
                        value={leg.buy_sell}
                        onChange={(e) => updateLeg(index, 'buy_sell', e.target.value)}
                        className="bg-[#0A0A0F] border border-white/[0.08] text-slate-300 rounded px-1.5 py-1 text-xs focus:outline-none"
                      >
                        <option value="BUY">BUY</option>
                        <option value="SELL">SELL</option>
                      </select>
                    </div>

                    {/* Strike Selector */}
                    <div className="flex flex-col gap-1 flex-1">
                      <label className="text-[9px] text-slate-500 uppercase tracking-wider">Strike</label>
                      <select
                        value={leg.strike}
                        onChange={(e) => updateLeg(index, 'strike', parseFloat(e.target.value))}
                        className="bg-[#0A0A0F] border border-white/[0.08] text-slate-300 rounded px-1.5 py-1 text-xs focus:outline-none"
                      >
                        {chainData?.chain.map(s => (
                          <option key={s.strike} value={s.strike}>{s.strike}</option>
                        )) || <option value={leg.strike}>{leg.strike}</option>}
                      </select>
                    </div>

                    {/* Option Type Selector */}
                    <div className="flex flex-col gap-1 w-14">
                      <label className="text-[9px] text-slate-500 uppercase tracking-wider">Type</label>
                      <select
                        value={leg.option_type}
                        onChange={(e) => updateLeg(index, 'option_type', e.target.value)}
                        className="bg-[#0A0A0F] border border-white/[0.08] text-slate-300 rounded px-1.5 py-1 text-xs focus:outline-none"
                      >
                        <option value="CE">CE</option>
                        <option value="PE">PE</option>
                      </select>
                    </div>

                    {/* Premium Input */}
                    <div className="flex flex-col gap-1 w-18">
                      <label className="text-[9px] text-slate-500 uppercase tracking-wider">Premium</label>
                      <input
                        type="number"
                        step="0.1"
                        value={leg.premium}
                        onChange={(e) => updateLeg(index, 'premium', parseFloat(e.target.value) || 0)}
                        className="bg-[#0A0A0F] border border-white/[0.08] text-slate-200 rounded px-1.5 py-1 text-xs w-full focus:outline-none font-mono"
                      />
                    </div>

                    {/* Remove button */}
                    <button
                      onClick={() => removeLeg(index)}
                      className="p-1.5 rounded bg-white/[0.02] hover:bg-red-500/10 border border-white/[0.06] hover:border-red-500/20 text-slate-500 hover:text-red-400 transition-colors self-end"
                      title="Remove Leg"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add custom leg / calculate button */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (chainData) {
                    const spot = chainData.spot
                    const strikes = chainData.chain.map(s => s.strike)
                    const atmStrike = strikes.reduce((prev, curr) => 
                      Math.abs(curr - spot) < Math.abs(prev - spot) ? curr : prev
                    )
                    const atmStrikeData = chainData.chain.find(s => s.strike === atmStrike)
                    const prem = atmStrikeData ? atmStrikeData.call.ltp : 100
                    
                    setSelectedStrategy('Custom')
                    setLegs(prev => [
                      ...prev,
                      { strike: atmStrike, premium: prem, option_type: 'CE', buy_sell: 'BUY' }
                    ])
                  }
                }}
                disabled={legs.length >= 4}
                className="flex-1 py-2 px-3 border border-white/[0.08] hover:border-white/[0.15] bg-white/[0.02] hover:bg-white/[0.04] text-slate-300 hover:text-slate-100 rounded-lg flex items-center justify-center gap-1.5 text-xs transition-colors disabled:opacity-40"
              >
                <Plus size={14} />
                Add Leg
              </button>
              
              <button
                onClick={() => setLegs([])}
                className="py-2 px-3 border border-red-500/10 hover:border-red-500/30 bg-red-500/5 hover:bg-red-500/10 text-red-400 hover:text-red-300 rounded-lg flex items-center justify-center gap-1.5 text-xs transition-colors"
              >
                Reset
              </button>
            </div>
          </GlassCard>

          {/* SVG Payoff Curve Container */}
          <GlassCard className="p-5 border-white/[0.04]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <TrendingUp className="text-amber-400" size={16} />
                <h2 className="text-sm font-semibold text-slate-200">Payoff Curve at Expiration</h2>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">
                {selectedStrategy}
              </span>
            </div>

            {loadingPayoff ? (
              <div className="h-64 flex flex-col items-center justify-center gap-3">
                <RefreshCw size={20} className="animate-spin text-amber-400" />
                <span className="text-xs text-slate-500">Calculating payoff P&L...</span>
              </div>
            ) : payoffError ? (
              <div className="h-64 flex flex-col items-center justify-center gap-2 text-center">
                <AlertTriangle size={24} className="text-red-400" />
                <span className="text-xs text-slate-400">{payoffError}</span>
              </div>
            ) : payoffData ? (
              renderSvgPayoff()
            ) : (
              <div className="h-64 flex flex-col items-center justify-center gap-2 text-center text-slate-500">
                <Layers size={24} className="opacity-40" />
                <span className="text-xs">Add legs to view the Strategy Payoff curve</span>
              </div>
            )}
          </GlassCard>
        </div>

      </div>
    </div>
  )
}
