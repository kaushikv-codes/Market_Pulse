import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, TrendingUp, TrendingDown, AlertTriangle, Zap, Clock } from 'lucide-react'
import GlassCard from '../components/GlassCard'
import MarketStateBanner from '../components/MarketStateBanner'
import { getGainersLosers, getSectors } from '../services/api'
import { useMarketState } from '../hooks/useMarketState'

const REFRESH_INTERVAL = 30 * 60 * 1000 // 30 minutes

function formatPrice(p) {
  return p ? `₹${Number(p).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'
}

function formatPct(p) {
  const n = Number(p)
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
}

function StockRow({ stock, rank }) {
  const isPositive = stock.change_pct >= 0
  return (
    <motion.tr
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.04 }}
      className="group"
    >
      <td className="py-2.5 text-slate-600 text-xs w-6">{rank + 1}</td>
      <td className="py-2.5">
        <div className="font-medium text-sm text-slate-200">{stock.symbol?.replace('.NS', '').replace('.BO', '')}</div>
        <div className="text-[10px] text-slate-600 truncate max-w-[100px]">{stock.name || '—'}</div>
      </td>
      <td className="py-2.5 text-right text-sm font-mono text-slate-300">{formatPrice(stock.price)}</td>
      <td className={`py-2.5 text-right text-sm font-semibold font-mono ${isPositive ? 'text-positive' : 'text-negative'}`}>
        {formatPct(stock.change_pct)}
      </td>
      <td className="py-2.5 text-right">
        <div className="relative h-1.5 w-20 bg-white/5 rounded-full overflow-hidden ml-auto">
          <div
            className={`absolute left-0 top-0 h-full rounded-full ${isPositive ? 'bg-emerald-500' : 'bg-red-500'}`}
            style={{ width: `${Math.min(100, Math.abs(stock.change_pct) * 15)}%` }}
          />
        </div>
      </td>
    </motion.tr>
  )
}

function SectorHeatmap({ sectors }) {
  if (!sectors?.length) return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
      {Array(11).fill(0).map((_, i) => (
        <div key={i} className="skeleton h-16 rounded-lg" />
      ))}
    </div>
  )

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
      {sectors.map((s, i) => {
        const pct = s.change_pct
        const isPos = pct >= 0
        const intensity = Math.min(1, Math.abs(pct) / 3)

        return (
          <motion.div
            key={s.name}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className="heatmap-tile relative overflow-hidden"
            style={{
              background: isPos
                ? `rgba(52, 211, 153, ${0.05 + intensity * 0.15})`
                : `rgba(239, 68, 68, ${0.05 + intensity * 0.15})`,
              borderColor: isPos
                ? `rgba(52, 211, 153, ${0.1 + intensity * 0.3})`
                : `rgba(239, 68, 68, ${0.1 + intensity * 0.3})`,
            }}
          >
            <div className="text-[11px] font-medium text-slate-300 truncate">{s.name}</div>
            <div className={`text-sm font-bold font-mono mt-1 ${isPos ? 'text-positive' : 'text-negative'}`}>
              {formatPct(pct)}
            </div>
            <div className="text-[9px] text-slate-600 mt-0.5">{s.label}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

function AuctionFlags({ sectors }) {
  const flags = []

  if (sectors?.length) {
    const trending = sectors.filter(s => s.momentum_score >= 70)
    const reversing = sectors.filter(s => s.momentum_score <= 30)

    trending.forEach(s => flags.push({
      type: 'trend',
      icon: Zap,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
      msg: `${s.name} sector showing strong auction momentum — likely to trend.`,
    }))

    reversing.forEach(s => flags.push({
      type: 'reversal',
      icon: AlertTriangle,
      color: 'text-red-400',
      bg: 'bg-red-500/10 border-red-500/20',
      msg: `${s.name} sector at extreme — reversal risk. Price likely rejecting current level.`,
    }))
  }

  if (!flags.length) {
    flags.push({
      type: 'balanced',
      icon: Clock,
      color: 'text-slate-400',
      bg: 'bg-slate-500/10 border-slate-500/20',
      msg: 'All sectors in balanced auction. No extreme flags at this time.',
    })
  }

  return (
    <div className="flex flex-col gap-2">
      {flags.slice(0, 4).map((f, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.08 }}
          className={`flex items-start gap-3 p-3 rounded-lg border text-xs ${f.bg}`}
        >
          <f.icon size={14} className={`mt-0.5 flex-shrink-0 ${f.color}`} />
          <span className="text-slate-400 leading-relaxed">{f.msg}</span>
        </motion.div>
      ))}
    </div>
  )
}

export default function LiveFeed() {
  const [data, setData] = useState({ gainers: [], losers: [] })
  const [sectors, setSectors] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [activeTab, setActiveTab] = useState('gainers')
  const { status } = useMarketState()

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [glRes, secRes] = await Promise.allSettled([
        getGainersLosers(),
        getSectors(),
      ])
      if (glRes.status === 'fulfilled') setData(glRes.value.data)
      if (secRes.status === 'fulfilled') setSectors(secRes.value.data.sectors || [])
      setLastUpdate(new Date())
    } catch (e) {
      console.error('LiveFeed fetch error:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const id = setInterval(fetchData, REFRESH_INTERVAL)
    return () => clearInterval(id)
  }, [fetchData])

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Live Market Feed</h1>
          <p className="text-xs text-slate-600 mt-0.5">NSE · BSE · Auto-refreshes every 30 min</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="lg:hidden">
            <MarketStateBanner />
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="btn-ghost flex items-center gap-2"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Pre-market banner */}
      {status === 'pre-market' && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="amber-border-card p-4 mb-6 flex items-center gap-3"
        >
          <Zap size={16} className="text-amber-400 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-amber-300">Pre-Market Session Active (8:45 – 9:15 AM IST)</div>
            <div className="text-xs text-slate-500 mt-0.5">
              Gift Nifty acts as proxy. Watch for gap-up/gap-down at 9:15 AM IST open.
            </div>
          </div>
        </motion.div>
      )}

      {/* Closed state */}
      {status === 'closed' && !loading && (
        <div className="glass-card p-4 mb-6 flex items-center gap-3 border-slate-700/50">
          <div className="w-2 h-2 rounded-full bg-slate-600" />
          <span className="text-slate-500 text-sm">
            Market closed — showing last known values. All prices in INR (₹).
          </span>
          <span className="ml-auto text-xs text-slate-700 font-mono">
            {lastUpdate ? `Last: ${lastUpdate.toLocaleTimeString('en-IN')}` : ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Gainers / Losers */}
        <div className="xl:col-span-2">
          <GlassCard className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-300">Top Movers</h2>
              <div className="flex gap-1">
                {['gainers', 'losers'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-200
                      ${activeTab === tab
                        ? tab === 'gainers'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-red-500/15 text-red-400 border border-red-500/30'
                        : 'text-slate-600 hover:text-slate-400'
                      }`}
                  >
                    {tab === 'gainers' ? '▲ Gainers' : '▼ Losers'}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {loading ? (
                  <div className="space-y-3">
                    {Array(8).fill(0).map((_, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="skeleton h-4 w-20 rounded" />
                        <div className="skeleton h-4 w-24 rounded ml-auto" />
                        <div className="skeleton h-4 w-16 rounded" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <table className="w-full data-table">
                    <thead>
                      <tr>
                        <th className="text-left">#</th>
                        <th className="text-left">Stock</th>
                        <th className="text-right">Price</th>
                        <th className="text-right">Change</th>
                        <th className="text-right">Move</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeTab === 'gainers' ? data.gainers : data.losers)?.map((stock, i) => (
                        <StockRow key={stock.symbol} stock={stock} rank={i} />
                      )) || (
                          <tr>
                            <td colSpan={5} className="text-center text-slate-600 py-8 text-sm">
                              No data available
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                )}
              </motion.div>
            </AnimatePresence>
          </GlassCard>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          {/* Auction Flags */}
          <GlassCard className="p-5">
            <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <AlertTriangle size={15} className="text-amber-400" />
              Auction Flags
            </h2>
            <AuctionFlags sectors={sectors} />
          </GlassCard>

          {/* Sector Heatmap */}
          <GlassCard className="p-5">
            <h2 className="text-sm font-semibold text-slate-300 mb-3">Sector Heatmap</h2>
            <SectorHeatmap sectors={sectors} />
          </GlassCard>
        </div>

      </div>
    </div>
  )
}
