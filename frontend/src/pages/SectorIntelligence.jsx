import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { PieChart, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import GlassCard from '../components/GlassCard'
import { getSectors } from '../services/api'

const LABEL_CONFIG = {
  'Likely to Trend': { color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', icon: TrendingUp },
  'Reversal Risk':   { color: 'text-red-400',   bg: 'bg-red-500/10 border-red-500/20',    icon: TrendingDown },
  'Balanced':        { color: 'text-slate-400',  bg: 'bg-slate-500/10 border-slate-500/20', icon: Minus },
}

function SectorCard({ sector, index }) {
  const pct = sector.change_pct
  const isPos = pct >= 0
  const intensity = Math.min(1, Math.abs(pct) / 4)
  const labelCfg = LABEL_CONFIG[sector.label] || LABEL_CONFIG.Balanced
  const Icon = labelCfg.icon

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard className="p-5 hover:scale-[1.02] transition-transform duration-200 cursor-default">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-sm font-semibold text-slate-200">{sector.name}</div>
            <div className="text-[10px] text-slate-600 mt-0.5 font-mono">{sector.symbol}</div>
          </div>
          <div className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${labelCfg.bg} ${labelCfg.color}`}>
            <Icon size={11} />
            {sector.label}
          </div>
        </div>

        {/* Change */}
        <div className={`text-2xl font-bold font-mono mb-3 ${isPos ? 'text-positive' : 'text-negative'}`}>
          {isPos ? '+' : ''}{pct.toFixed(2)}%
        </div>

        {/* Momentum bar */}
        <div className="mb-2">
          <div className="flex justify-between text-[10px] text-slate-600 mb-1.5">
            <span>Momentum</span>
            <span>{sector.momentum_score}/100</span>
          </div>
          <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${sector.momentum_score}%` }}
              transition={{ delay: index * 0.05 + 0.2, duration: 0.6, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{
                background: isPos
                  ? `rgba(52, 211, 153, ${0.4 + intensity * 0.6})`
                  : `rgba(239, 68, 68, ${0.4 + intensity * 0.6})`,
              }}
            />
          </div>
        </div>

        {/* Color intensity indicator */}
        <div
          className="h-0.5 rounded-full mt-3"
          style={{
            background: isPos
              ? `linear-gradient(to right, transparent, rgba(52,211,153,${0.3 + intensity * 0.7}))`
              : `linear-gradient(to right, transparent, rgba(239,68,68,${0.3 + intensity * 0.7}))`,
          }}
        />
      </GlassCard>
    </motion.div>
  )
}

function SummaryPill({ label, count, cfg }) {
  const Icon = cfg.icon
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm ${cfg.bg} ${cfg.color}`}>
      <Icon size={14} />
      <span className="font-semibold">{count}</span>
      <span className="text-xs opacity-70">{label}</span>
    </div>
  )
}

export default function SectorIntelligence() {
  const [sectors, setSectors] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [sortBy, setSortBy] = useState('momentum') // 'momentum' | 'change'

  const fetchSectors = async () => {
    setLoading(true)
    try {
      const res = await getSectors()
      setSectors(res.data.sectors || [])
      setLastUpdate(new Date())
    } catch (e) {
      console.error('Sectors error:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSectors()
    const id = setInterval(fetchSectors, 30 * 60 * 1000)
    return () => clearInterval(id)
  }, [])

  const sorted = [...sectors].sort((a, b) =>
    sortBy === 'momentum' ? b.momentum_score - a.momentum_score : b.change_pct - a.change_pct
  )

  const counts = {
    trend: sectors.filter(s => s.label === 'Likely to Trend').length,
    reversal: sectors.filter(s => s.label === 'Reversal Risk').length,
    balanced: sectors.filter(s => s.label === 'Balanced').length,
  }

  // FII/DII note (static structural note — live FII/DII requires NSE scraping beyond free APIs)
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
            <PieChart size={20} className="text-amber-400" />
            Sector Intelligence
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">11 NSE sectors · Momentum · Auction context</p>
        </div>
        <button onClick={fetchSectors} disabled={loading} className="btn-ghost flex items-center gap-2">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Summary */}
      {!loading && (
        <div className="flex flex-wrap gap-3 mb-5">
          <SummaryPill label="Likely to Trend" count={counts.trend} cfg={LABEL_CONFIG['Likely to Trend']} />
          <SummaryPill label="Reversal Risk" count={counts.reversal} cfg={LABEL_CONFIG['Reversal Risk']} />
          <SummaryPill label="Balanced" count={counts.balanced} cfg={LABEL_CONFIG['Balanced']} />
          {lastUpdate && (
            <div className="text-xs text-slate-600 ml-auto flex items-center">
              Updated {lastUpdate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST
            </div>
          )}
        </div>
      )}

      {/* FII/DII banner */}
      <GlassCard className="p-4 mb-5 border-amber-500/10">
        <div className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-amber-500/50 mt-1 flex-shrink-0" />
          <div>
            <div className="text-xs font-semibold text-amber-400 mb-1">Institutional Flow (FII/DII) — {today}</div>
            <div className="text-[11px] text-slate-600 leading-relaxed">
              Live FII/DII data is sourced from NSE Bhav Copy files (published after market close at ~6 PM IST).
              For intraday institutional positioning, watch sectors with momentum score ≥ 70 — these reflect active institutional auctioning.
              Sector ETF price action is the most real-time proxy for institutional flow available via free APIs.
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Sort */}
      <div className="flex gap-2 mb-5">
        <span className="text-xs text-slate-600 flex items-center">Sort by:</span>
        {[['momentum', 'Momentum Score'], ['change', '% Change']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setSortBy(val)}
            className={`px-3 py-1 rounded-lg text-xs border transition-all duration-200
              ${sortBy === val
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'text-slate-600 border-white/[0.06] hover:text-slate-400'
              }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sector grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array(11).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-40 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sorted.map((sector, i) => (
            <SectorCard key={sector.name} sector={sector} index={i} />
          ))}
        </div>
      )}

      {/* AMT context note */}
      <GlassCard className="p-4 mt-6">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Reading the Sector Auction</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px] text-slate-600 leading-relaxed">
          <div>
            <span className="text-amber-400 font-medium">Likely to Trend</span> — Value Area is wide. Price has moved significantly away from POC. Institutions are actively auctioning in one direction.
          </div>
          <div>
            <span className="text-red-400 font-medium">Reversal Risk</span> — Price has moved to an extreme. Value Area is narrow or price is far from VWAP. The auction may be exhausted.
          </div>
          <div>
            <span className="text-slate-400 font-medium">Balanced</span> — Value Area is tight around POC. Neither buyers nor sellers dominate. Wait for a directional break.
          </div>
        </div>
      </GlassCard>
    </div>
  )
}
