import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, RefreshCw, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import GlassCard from '../components/GlassCard'
import SignalBadge from '../components/SignalBadge'
import TermTooltip from '../components/TermTooltip'
import { getAllSignals } from '../services/api'

const SYMBOL_LABELS = {
  '^NSEI': 'Nifty 50',
  '^NSEBANK': 'Bank Nifty',
  'RELIANCE.NS': 'Reliance',
  'TCS.NS': 'TCS',
  'HDFCBANK.NS': 'HDFC Bank',
  'INFY.NS': 'Infosys',
  'ICICIBANK.NS': 'ICICI Bank',
  'WIPRO.NS': 'Wipro',
  'BHARTIARTL.NS': 'Bharti Airtel',
  'AXISBANK.NS': 'Axis Bank',
}

function formatPrice(p) {
  return p > 0 ? `₹${Number(p).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'
}

function PredictionBar({ low, high, current }) {
  if (!low || !high || low === high) return null
  const range = high - low
  const pos = ((current - low) / range) * 100
  return (
    <div className="mt-3">
      <div className="flex justify-between text-[10px] text-slate-600 mb-1.5">
        <span>{formatPrice(low)}</span>
        <span className="text-slate-500">5-Day Predicted Range</span>
        <span>{formatPrice(high)}</span>
      </div>
      <div className="relative h-2 rounded-full bg-white/5 overflow-visible">
        <div
          className="absolute h-full rounded-full bg-gradient-to-r from-red-500/30 via-amber-500/30 to-emerald-500/30"
          style={{ width: '100%' }}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-400 border-2 border-[#0A0A0F] shadow-lg"
          style={{ left: `${Math.max(0, Math.min(97, pos))}%` }}
        />
      </div>
    </div>
  )
}

function SignalCard({ signal, index }) {
  const [expanded, setExpanded] = useState(false)
  const label = SYMBOL_LABELS[signal.symbol] || signal.symbol?.replace('.NS', '')
  const hasError = signal.confidence === 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <GlassCard className={`p-5 ${hasError ? 'opacity-60' : ''}`}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="text-sm font-semibold text-slate-200">{label}</div>
            <div className="text-[10px] text-slate-600 mt-0.5 font-mono">{signal.symbol}</div>
          </div>
          <SignalBadge direction={signal.direction} confidence={signal.confidence} />
        </div>

        {/* Price levels */}
        {!hasError && (
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="bg-white/[0.03] rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-600">Current</div>
              <div className="text-xs font-mono font-semibold text-slate-300 mt-0.5">
                {formatPrice(signal.current_price)}
              </div>
            </div>
            <div className="bg-amber-500/5 border border-amber-500/15 rounded-lg p-2 text-center">
              <div className="text-[10px] text-amber-600">
                <TermTooltip term="POC (Point of Control)">Key Level</TermTooltip>
              </div>
              <div className="text-xs font-mono font-semibold text-amber-400 mt-0.5">
                {formatPrice(signal.key_level)}
              </div>
            </div>
            <div className="bg-white/[0.03] rounded-lg p-2 text-center">
              <div className="text-[10px] text-slate-600">VWAP</div>
              <div className="text-xs font-mono font-semibold text-slate-300 mt-0.5">
                {formatPrice(signal.vwap)}
              </div>
            </div>
          </div>
        )}

        {/* Predicted range */}
        {!hasError && (
          <PredictionBar
            low={signal.predicted_range_low}
            high={signal.predicted_range_high}
            current={signal.current_price}
          />
        )}

        {/* AMT Reason */}
        <div className="mt-3">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-amber-400 transition-colors duration-200 w-full text-left"
          >
            <AlertCircle size={12} />
            <TermTooltip term="AMT (Auction Market Theory)" showIcon={false}>AMT</TermTooltip> signal explanation
            {expanded ? <ChevronUp size={12} className="ml-auto" /> : <ChevronDown size={12} className="ml-auto" />}
          </button>

          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-2 text-[11px] text-slate-500 leading-relaxed bg-white/[0.03] rounded-lg p-3 border border-white/[0.04]"
            >
              {signal.reason}
            </motion.div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  )
}

export default function Predictions() {
  const [signals, setSignals] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [filter, setFilter] = useState('All')

  const fetchSignals = async () => {
    setLoading(true)
    try {
      const res = await getAllSignals()
      setSignals(res.data.signals || [])
      setLastUpdated(new Date())
    } catch (e) {
      console.error('Signals fetch error:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSignals()
  }, [])

  const FILTERS = ['All', 'Bullish', 'Bearish', 'Neutral']
  const filtered = filter === 'All' ? signals : signals.filter(s => s.direction === filter)

  const counts = {
    Bullish: signals.filter(s => s.direction === 'Bullish').length,
    Bearish: signals.filter(s => s.direction === 'Bearish').length,
    Neutral: signals.filter(s => s.direction === 'Neutral').length,
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
            <TrendingUp size={20} className="text-amber-400" />
            5-Day Prediction Panel
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">Rule-based AMT signals only · No ML · All reasons cited in plain English</p>
        </div>
        <button
          onClick={fetchSignals}
          disabled={loading}
          className="btn-ghost flex items-center gap-2"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Summary pills */}
      {!loading && (
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="badge-bullish text-sm px-3 py-1">▲ {counts.Bullish} Bullish</div>
          <div className="badge-bearish text-sm px-3 py-1">▼ {counts.Bearish} Bearish</div>
          <div className="badge-neutral text-sm px-3 py-1">— {counts.Neutral} Neutral</div>
          {lastUpdated && (
            <div className="text-xs text-slate-600 ml-auto flex items-center gap-1">
              Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST
            </div>
          )}
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-1.5 mb-5">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border
              ${filter === f
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'text-slate-600 border-white/[0.06] hover:text-slate-400 hover:border-white/10'
              }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Disclaimer */}
      <div className="glass-card p-3 mb-5 border-amber-500/10">
        <p className="text-[11px] text-slate-600 leading-relaxed">
          ⚠️ These are rule-based directional signals derived from Auction Market Theory (AMT) applied to prior session data. They are analytical observations — not financial advice. Always use a stop-loss. Never trade without risk management.
        </p>
      </div>

      {/* Signal cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-48 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((signal, i) => (
            <SignalCard key={signal.symbol} signal={signal} index={i} />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full glass-card p-12 text-center text-slate-600">
              No signals match the selected filter.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
