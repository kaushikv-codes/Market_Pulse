import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Target, RefreshCw, AlertTriangle, ShieldCheck, TrendingUp, TrendingDown,
  Minus, Layers, BarChart2, BookOpen, ChevronDown, ChevronUp,
  Plus, Trash2, Edit3, CheckCircle, X, Calculator, Activity,
  Zap, ArrowUpRight, ArrowDownRight, Calendar
} from 'lucide-react'
import GlassCard from '../components/GlassCard'
import TermTooltip from '../components/TermTooltip'
import NextDayPrediction from './NextDayPrediction'
import { getLiveStrategies, getTrades, addTrade, deleteTrade, updateTrade } from '../services/api'

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmt = (n, dec = 2) =>
  n ? `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : '—'

const COLOR = {
  emerald: {
    bg: 'bg-emerald-500/10', border: 'border-emerald-500/25',
    text: 'text-emerald-400', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    bar: 'bg-emerald-500',
  },
  red: {
    bg: 'bg-red-500/10', border: 'border-red-500/25',
    text: 'text-red-400', badge: 'bg-red-500/15 text-red-400 border-red-500/25',
    bar: 'bg-red-500',
  },
  amber: {
    bg: 'bg-amber-500/10', border: 'border-amber-500/25',
    text: 'text-amber-400', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
    bar: 'bg-amber-500',
  },
  purple: {
    bg: 'bg-purple-500/10', border: 'border-purple-500/25',
    text: 'text-purple-400', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/25',
    bar: 'bg-purple-500',
  },
  blue: {
    bg: 'bg-blue-500/10', border: 'border-blue-500/25',
    text: 'text-blue-400', badge: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    bar: 'bg-blue-500',
  },
  orange: {
    bg: 'bg-orange-500/10', border: 'border-orange-500/25',
    text: 'text-orange-400', badge: 'bg-orange-500/15 text-orange-400 border-orange-500/25',
    bar: 'bg-orange-500',
  },
  slate: {
    bg: 'bg-slate-500/10', border: 'border-slate-500/20',
    text: 'text-slate-400', badge: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    bar: 'bg-slate-500',
  },
}

// ─── VIX Gauge ──────────────────────────────────────────────────────────────
function VixGauge({ vix }) {
  // Scale 8–30
  const pct = Math.min(100, Math.max(0, ((vix - 8) / 22) * 100))
  const zones = [
    { label: 'Very Low', end: 14, color: '#3b82f6' },
    { label: 'Normal', end: 50, color: '#f59e0b' },
    { label: 'Elevated', end: 64, color: '#f97316' },
    { label: 'High', end: 100, color: '#ef4444' },
  ]

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[10px] text-slate-600 mb-1">
        <span>8</span>
        <span className="text-amber-400 font-bold text-sm">VIX {vix}%</span>
        <span>30+</span>
      </div>
      <div className="relative h-3 rounded-full overflow-hidden bg-white/5">
        <div className="absolute inset-0 flex">
          <div className="h-full flex-1" style={{ background: 'linear-gradient(to right, #3b82f6, #f59e0b, #f97316, #ef4444)' }} />
        </div>
        <div
          className="absolute top-0 bottom-0 right-0 bg-[#0A0A0F]"
          style={{ left: `${pct}%` }}
        />
        {/* Needle */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-2 h-5 rounded-full bg-white shadow-lg"
          style={{ left: `${pct}%`, transform: 'translate(-50%, -50%)' }}
        />
      </div>
      <div className="flex mt-1.5 gap-1">
        {['Very Low', 'Normal', 'Elevated', 'High Fear'].map((z, i) => (
          <div key={z} className="flex-1 text-center text-[9px] text-slate-600">{z}</div>
        ))}
      </div>
    </div>
  )
}

// ─── Market Regime Header ────────────────────────────────────────────────────
function RegimeHeader({ data, loading, onRefresh }) {
  const { vix = 0, vix_info = {}, market_direction = {}, nifty = {}, bank_nifty = {}, market_summary = '' } = data || {}
  const cc = COLOR[vix_info.color || 'amber']
  const dirColor = market_direction.direction === 'Bullish' ? 'text-emerald-400'
    : market_direction.direction === 'Bearish' ? 'text-red-400' : 'text-slate-400'
  const DirIcon = market_direction.direction === 'Bullish' ? TrendingUp
    : market_direction.direction === 'Bearish' ? TrendingDown : Minus

  return (
    <GlassCard className="p-5">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* VIX section */}
        <div className="lg:w-72 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-amber-400" />
              <span className="text-sm font-bold text-slate-200">Market Volatility Regime</span>
            </div>
            <button
              onClick={onRefresh}
              className="p-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] hover:border-amber-500/30 text-slate-500 hover:text-amber-400 transition-colors"
              title="Refresh strategies"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {loading ? (
            <div className="h-16 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <VixGauge vix={vix} />
              <div className={`mt-3 px-3 py-2 rounded-lg ${cc.bg} border ${cc.border}`}>
                <span className={`text-xs font-bold ${cc.text}`}>{vix_info.label || 'Loading...'}</span>
              </div>
            </>
          )}
        </div>

        {/* Divider */}
        <div className="hidden lg:block w-px bg-white/[0.06]" />

        {/* Direction + stats */}
        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Market Direction */}
          <div className="col-span-2 md:col-span-1">
            <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-2">Market Direction</div>
            <div className={`flex items-center gap-2 text-base font-bold ${dirColor}`}>
              <DirIcon size={18} />
              {market_direction.direction || '—'}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">{market_direction.label}</div>
          </div>

          {/* Nifty */}
          <div>
            <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-2">
              <TermTooltip term="Nifty 50" showIcon={false}>Nifty 50</TermTooltip>
            </div>
            <div className="text-sm font-bold font-mono text-slate-200">
              {nifty.price ? `₹${nifty.price.toLocaleString('en-IN')}` : '—'}
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5 font-mono">
              <TermTooltip term="POC (Point of Control)" showIcon={false}>POC</TermTooltip>{' '}
              {nifty.poc ? `₹${nifty.poc.toLocaleString('en-IN')}` : '—'}
            </div>
          </div>

          {/* Bank Nifty */}
          <div>
            <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-2">
              <TermTooltip term="Bank Nifty" showIcon={false}>Bank Nifty</TermTooltip>
            </div>
            <div className="text-sm font-bold font-mono text-slate-200">
              {bank_nifty.price ? `₹${bank_nifty.price.toLocaleString('en-IN')}` : '—'}
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5">{bank_nifty.direction || '—'}</div>
          </div>

          {/* Approach */}
          <div className="col-span-2 md:col-span-1">
            <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-2">Recommended Approach</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">{vix_info.recommended_approach || '—'}</p>
          </div>
        </div>
      </div>

      {/* Summary banner */}
      {market_summary && (
        <div className="mt-4 p-3 rounded-lg bg-amber-500/5 border border-amber-500/10 flex items-start gap-2">
          <Zap size={13} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-slate-400 leading-relaxed">{market_summary}</p>
        </div>
      )}
    </GlassCard>
  )
}

// ─── Option Strategy Card ────────────────────────────────────────────────────
function OptionStrategyCard({ strat, index }) {
  const [expanded, setExpanded] = useState(false)
  const cc = COLOR[strat.color] || COLOR.amber
  const biasIcon = strat.bias === 'Bullish' ? <TrendingUp size={14} />
    : strat.bias === 'Bearish' ? <TrendingDown size={14} />
    : <Minus size={14} />

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
    >
      <GlassCard className={`border ${cc.border} hover:bg-white/[0.02] transition-colors`}>
        <div className="p-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-9 h-9 rounded-xl ${cc.bg} flex items-center justify-center flex-shrink-0`}>
                <Layers size={16} className={cc.text} />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100">{strat.name}</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${cc.badge}`}>
                    {biasIcon}{strat.bias}
                  </span>
                  <span className="text-[10px] text-slate-600">· {strat.vix_preference}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2 text-[10px] text-right">
              <div className="text-center">
                <div className="text-slate-600">Risk</div>
                <div className="text-red-400 font-semibold">{strat.risk}</div>
              </div>
              <div className="w-px bg-white/[0.06]" />
              <div className="text-center">
                <div className="text-slate-600">Reward</div>
                <div className="text-emerald-400 font-semibold">{strat.reward}</div>
              </div>
            </div>
          </div>

          {/* Setup highlight */}
          <div className={`text-[11px] font-mono px-3 py-2 rounded-lg ${cc.bg} border ${cc.border} text-slate-300 mb-3`}>
            📋 {strat.setup}
          </div>

          {/* Reasoning (always visible) */}
          <p className="text-[11px] text-slate-400 leading-relaxed mb-2">{strat.reasoning}</p>

          {/* Expand button */}
          <button
            onClick={() => setExpanded(!expanded)}
            className={`flex items-center gap-1 text-[11px] ${cc.text} hover:opacity-80 transition-opacity`}
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? 'Less detail' : 'Entry, Stop & Profit details'}
          </button>

          {/* Expandable details */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white/[0.03] rounded-lg p-2.5">
                      <div className="text-[9px] text-emerald-500 font-semibold uppercase tracking-wider mb-1">Max Profit</div>
                      <div className="text-slate-300">{strat.max_profit}</div>
                    </div>
                    <div className="bg-white/[0.03] rounded-lg p-2.5">
                      <div className="text-[9px] text-red-500 font-semibold uppercase tracking-wider mb-1">Max Loss</div>
                      <div className="text-slate-300">{strat.max_loss}</div>
                    </div>
                  </div>
                  <div className="bg-amber-500/5 border border-amber-500/10 rounded-lg p-2.5 text-[11px]">
                    <div className="text-[9px] text-amber-500 font-semibold uppercase tracking-wider mb-1">Entry Note</div>
                    <div className="text-slate-400 leading-relaxed">{strat.entry_note}</div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassCard>
    </motion.div>
  )
}

// ─── Stock Setup Card ────────────────────────────────────────────────────────
function StockSetupCard({ setup, index }) {
  const [expanded, setExpanded] = useState(false)
  const isBull = setup.direction === 'Bullish'
  const cc = COLOR[setup.color] || COLOR.amber
  const rrColor = setup.rr_ratio >= 2 ? 'text-emerald-400' : setup.rr_ratio >= 1.5 ? 'text-amber-400' : 'text-slate-400'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard className={`border ${cc.border} hover:bg-white/[0.02] transition-colors`}>
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-lg ${cc.bg} flex-shrink-0 flex items-center justify-center`}>
                {isBull ? <ArrowUpRight size={16} className={cc.text} /> : <ArrowDownRight size={16} className={cc.text} />}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-100">{setup.label}</div>
                <div className="text-[10px] text-slate-600 font-mono">{setup.symbol}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-bold px-2 py-1 rounded border ${cc.badge}`}>
                {setup.action}
              </span>
              <div className="text-right">
                <div className="text-[9px] text-slate-600">R:R</div>
                <div className={`text-xs font-bold ${rrColor}`}>1:{setup.rr_ratio}</div>
              </div>
            </div>
          </div>

          {/* Current price vs key levels */}
          <div className="grid grid-cols-4 gap-2 mb-3 text-center text-[10px]">
            <div className="bg-white/[0.02] rounded-lg py-1.5">
              <div className="text-slate-600 mb-0.5">Current</div>
              <div className="text-slate-300 font-mono text-[11px]">{fmt(setup.current_price)}</div>
            </div>
            <div className="bg-amber-500/5 border border-amber-500/10 rounded-lg py-1.5">
              <div className="text-amber-600 mb-0.5">Entry</div>
              <div className="text-amber-400 font-mono font-semibold text-[11px]">{fmt(setup.entry)}</div>
            </div>
            <div className="bg-red-500/5 border border-red-500/10 rounded-lg py-1.5">
              <div className="text-red-600 mb-0.5">
                <TermTooltip term="Stop Loss (SL)" showIcon={false}>Stop</TermTooltip>
              </div>
              <div className="text-red-400 font-mono font-semibold text-[11px]">{fmt(setup.stop)}</div>
            </div>
            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg py-1.5">
              <div className="text-emerald-600 mb-0.5">
                <TermTooltip term="Target / Take Profit" showIcon={false}>Target</TermTooltip>
              </div>
              <div className="text-emerald-400 font-mono font-semibold text-[11px]">{fmt(setup.target)}</div>
            </div>
          </div>

          {/* Confidence */}
          <div className="flex items-center gap-2 mb-3">
            <div className="text-[10px] text-slate-600">Signal Confidence</div>
            <div className="flex-1 h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${cc.bar} transition-all`}
                style={{ width: `${setup.confidence}%` }}
              />
            </div>
            <div className={`text-[10px] font-bold ${cc.text}`}>{setup.confidence}%</div>
          </div>

          {/* Expand */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-amber-400 transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? 'Hide' : 'AMT Setup Analysis'}
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 p-3 bg-white/[0.02] border border-white/[0.04] rounded-lg">
                  <div className="flex gap-4 mb-2 text-[10px]">
                    <span className="text-slate-600">
                      <TermTooltip term="POC (Point of Control)" showIcon={false}>POC</TermTooltip>{' '}
                      <span className="text-slate-400 font-mono">{fmt(setup.poc)}</span>
                    </span>
                    <span className="text-slate-600">
                      <TermTooltip term="VAH (Value Area High)" showIcon={false}>VAH</TermTooltip>{' '}
                      <span className="text-slate-400 font-mono">{fmt(setup.vah)}</span>
                    </span>
                    <span className="text-slate-600">
                      <TermTooltip term="VAL (Value Area Low)" showIcon={false}>VAL</TermTooltip>{' '}
                      <span className="text-slate-400 font-mono">{fmt(setup.val)}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{setup.reason}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassCard>
    </motion.div>
  )
}

// ─── Risk Guidelines Panel ───────────────────────────────────────────────────
function RiskPanel({ guidelines, vix }) {
  if (!guidelines) return null
  const { risk_per_trade_pct, max_open_positions, max_daily_loss_pct, stop_wideness, option_note, rules } = guidelines

  const vixRegimeColor = vix < 14 ? 'emerald' : vix < 18 ? 'amber' : vix < 22 ? 'orange' : 'red'
  const cc = COLOR[vixRegimeColor]

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <GlassCard className="p-4 text-center">
          <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1.5">Risk Per Trade</div>
          <div className={`text-2xl font-bold ${cc.text}`}>{risk_per_trade_pct}%</div>
          <div className="text-[10px] text-slate-600 mt-1">of total capital</div>
        </GlassCard>
        <GlassCard className="p-4 text-center">
          <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1.5">Max Positions</div>
          <div className={`text-2xl font-bold ${cc.text}`}>{max_open_positions}</div>
          <div className="text-[10px] text-slate-600 mt-1">simultaneous trades</div>
        </GlassCard>
        <GlassCard className="p-4 text-center col-span-2 md:col-span-1">
          <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-1.5">Daily Loss Limit</div>
          <div className={`text-2xl font-bold text-red-400`}>{max_daily_loss_pct}%</div>
          <div className="text-[10px] text-slate-600 mt-1">stop trading for the day</div>
        </GlassCard>
      </div>

      {/* Stop wideness note */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Target size={14} className={cc.text} />
          <span className="text-xs font-semibold text-slate-300">Stop-Loss Width (Current VIX: {vix}%)</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">{stop_wideness}</p>
      </GlassCard>

      {/* Options note */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Layers size={14} className={cc.text} />
          <span className="text-xs font-semibold text-slate-300">Options Position Sizing</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">{option_note}</p>
      </GlassCard>

      {/* Rules */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck size={14} className="text-amber-400" />
          <span className="text-xs font-semibold text-slate-300">Golden Rules for this Regime</span>
        </div>
        <ul className="space-y-2">
          {(rules || []).map((rule, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-amber-500 font-bold text-[11px] flex-shrink-0 mt-0.5">{i + 1}.</span>
              <span className="text-[11px] text-slate-400 leading-relaxed">{rule}</span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>
  )
}

// ─── Trade Log (CRUD) ────────────────────────────────────────────────────────
const today = () => new Date().toISOString().split('T')[0]
const EMPTY_TRADE = { instrument: '', entry: '', stop: '', target: '', notes: '', result: 'Open', date: today() }

function TradeLog() {
  const [trades, setTrades] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_TRADE)
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getTrades().then(r => setTrades(r.data?.trades || [])).catch(() => {})
  }, [])

  const reload = () => getTrades().then(r => setTrades(r.data?.trades || [])).catch(() => {})

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = {
        instrument: form.instrument,
        entry: parseFloat(form.entry),
        stop: parseFloat(form.stop),
        target: parseFloat(form.target),
        notes: form.notes || '',
        result: form.result || 'Open',
        date: form.date || today(),
      }
      if (editId) await updateTrade(editId, payload)
      else await addTrade(payload)
      setForm(EMPTY_TRADE)
      setEditId(null)
      setShowForm(false)
      reload()
    } catch (e) {
      console.error(e)
    }
    setSaving(false)
  }

  const handleEdit = (t) => {
    setForm({ instrument: t.instrument, entry: t.entry, stop: t.stop, target: t.target, notes: t.notes || '', result: t.result || 'Open', date: t.date || today() })
    setEditId(t.id)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    await deleteTrade(id).catch(() => {})
    reload()
  }

  const rr = (e, s, t) => {
    const risk = Math.abs(e - s)
    const rew = Math.abs(t - e)
    return risk > 0 ? (rew / risk).toFixed(1) : '—'
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-200">My Trade Log</h3>
        <button
          onClick={() => { setForm(EMPTY_TRADE); setEditId(null); setShowForm(true) }}
          className="flex items-center gap-1.5 text-xs bg-amber-500/10 border border-amber-500/25 text-amber-400 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg transition-colors"
        >
          <Plus size={13} />
          Log Trade
        </button>
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <GlassCard className="p-4 border border-amber-500/15">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                {[
                  { key: 'instrument', label: 'Instrument', placeholder: 'NIFTY 24500 CE, TCS...' },
                  { key: 'entry', label: 'Entry ₹', placeholder: '24500' },
                  { key: 'stop', label: 'Stop Loss ₹', placeholder: '24300' },
                  { key: 'target', label: 'Target ₹', placeholder: '24900' },
                  { key: 'date', label: 'Date', placeholder: 'YYYY-MM-DD' },
                  { key: 'notes', label: 'Notes (optional)', placeholder: 'Bull Call Spread...' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="text-[10px] text-slate-600 uppercase tracking-wider block mb-1">{label}</label>
                    <input
                      value={form[key]}
                      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className="w-full bg-white/[0.03] border border-white/[0.08] focus:border-amber-500/40 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none transition-colors"
                    />
                  </div>
                ))}
                <div>
                  <label className="text-[10px] text-slate-600 uppercase tracking-wider block mb-1">Result</label>
                  <select
                    value={form.result}
                    onChange={e => setForm(f => ({ ...f, result: e.target.value }))}
                    className="w-full bg-white/[0.03] border border-white/[0.08] focus:border-amber-500/40 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none cursor-pointer"
                  >
                    <option value="Open">Open</option>
                    <option value="Win">Win ✓</option>
                    <option value="Loss">Loss ✗</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 text-xs bg-amber-500 text-black font-bold px-4 py-2 rounded-lg hover:bg-amber-400 transition-colors disabled:opacity-50">
                  <CheckCircle size={13} />{saving ? 'Saving...' : editId ? 'Update' : 'Save Trade'}
                </button>
                <button onClick={() => setShowForm(false)} className="flex items-center gap-1.5 text-xs bg-white/[0.04] border border-white/[0.08] text-slate-400 px-3 py-2 rounded-lg hover:bg-white/[0.07] transition-colors">
                  <X size={13} />Cancel
                </button>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trades table */}
      {trades.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <BookOpen size={28} className="text-slate-700 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No trades logged yet.</p>
          <p className="text-xs text-slate-600 mt-1">Click "Log Trade" to track your live positions.</p>
        </GlassCard>
      ) : (
        <GlassCard className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.06] text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Instrument</th>
                <th className="py-2.5 px-3">Entry</th>
                <th className="py-2.5 px-3">
                  <TermTooltip term="Stop Loss (SL)" showIcon={false}>Stop</TermTooltip>
                </th>
                <th className="py-2.5 px-3">Target</th>
                <th className="py-2.5 px-3">R:R</th>
                <th className="py-2.5 px-3">Result</th>
                <th className="py-2.5 px-3" />
              </tr>
            </thead>
            <tbody>
              {trades.map(t => (
                <tr key={t.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="py-2 px-3 text-slate-600 font-mono text-[10px]">{t.date}</td>
                  <td className="py-2 px-3 text-slate-200 font-semibold">{t.instrument}</td>
                  <td className="py-2 px-3 font-mono text-amber-400">{fmt(t.entry)}</td>
                  <td className="py-2 px-3 font-mono text-red-400">{fmt(t.stop)}</td>
                  <td className="py-2 px-3 font-mono text-emerald-400">{fmt(t.target)}</td>
                  <td className="py-2 px-3 font-mono text-slate-300">1:{rr(t.entry, t.stop, t.target)}</td>
                  <td className="py-2 px-3">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      t.result === 'Win' ? 'bg-emerald-500/10 text-emerald-400'
                      : t.result === 'Loss' ? 'bg-red-500/10 text-red-400'
                      : 'bg-slate-500/10 text-slate-400'
                    }`}>{t.result || 'Open'}</span>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1">
                      <button onClick={() => handleEdit(t)} className="p-1 text-slate-600 hover:text-amber-400 transition-colors">
                        <Edit3 size={12} />
                      </button>
                      <button onClick={() => handleDelete(t.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </GlassCard>
      )}
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
const TABS = [
  { key: 'options',  label: 'F&O Strategies',   icon: Layers },
  { key: 'stocks',   label: 'Stock Setups',      icon: BarChart2 },
  { key: 'risk',     label: 'Risk Rules',         icon: ShieldCheck },
  { key: 'log',      label: 'Trade Log',          icon: BookOpen },
  { key: 'tomorrow', label: "Tomorrow's Plan",   icon: Calendar },
]

export default function StrategyHub() {
  const [liveData, setLiveData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('options')
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchStrategies = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getLiveStrategies()
      setLiveData(res.data)
      setLastUpdated(new Date())
    } catch (e) {
      setError('Could not load live strategies. Is the backend running?')
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchStrategies() }, [fetchStrategies])

  const optionStrategies = liveData?.option_strategies || []
  const stockSetups = liveData?.stock_setups || []
  const riskGuidelines = liveData?.risk_guidelines || null
  const vix = liveData?.vix || 0

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.06] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Target className="text-amber-400" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">Strategy & Risk Hub</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live market-driven F&O and stock strategies — powered by AMT signals + India VIX
            </p>
          </div>
        </div>
        {lastUpdated && (
          <div className="text-[10px] text-slate-600">
            Updated {lastUpdated.toLocaleTimeString('en-IN')} IST
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* Market Regime Header */}
      <RegimeHeader data={liveData} loading={loading} onRefresh={fetchStrategies} />

      {/* Tabs */}
      <div className="flex gap-1 bg-white/[0.02] border border-white/[0.06] p-1 rounded-xl">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200
              ${activeTab === key
                ? 'bg-amber-500/15 border border-amber-500/25 text-amber-400'
                : 'text-slate-500 hover:text-slate-300'
              }`}
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'options' && (
          <motion.div key="options" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {loading ? (
              <div className="py-20 flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
                <p className="text-sm text-slate-500">Calculating live strategies...</p>
              </div>
            ) : optionStrategies.length === 0 ? (
              <GlassCard className="p-10 text-center">
                <AlertTriangle size={28} className="text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400">No option strategies generated. Check backend connection.</p>
              </GlassCard>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Layers size={14} className="text-amber-400" />
                  <span className="text-xs font-semibold text-slate-400">
                    Recommended F&O Strategies · Based on VIX {vix}% + {liveData?.market_direction?.direction || '—'} Market
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {optionStrategies.map((strat, i) => (
                    <OptionStrategyCard key={strat.name} strat={strat} index={i} />
                  ))}
                </div>
                <p className="text-[10px] text-slate-600 text-center pt-2">
                  ⚠️ Strategies are AMT rule-based educational suggestions, not financial advice.
                  Always verify with your broker and risk manager before trading.
                </p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'stocks' && (
          <motion.div key="stocks" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {loading ? (
              <div className="py-20 flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
                <p className="text-sm text-slate-500">Scanning AMT signals...</p>
              </div>
            ) : stockSetups.length === 0 ? (
              <GlassCard className="p-10 text-center">
                <BarChart2 size={28} className="text-slate-600 mx-auto mb-2" />
                <p className="text-slate-400">No high-confidence stock setups right now. Markets may be neutral/choppy.</p>
              </GlassCard>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <BarChart2 size={14} className="text-amber-400" />
                  <span className="text-xs font-semibold text-slate-400">
                    Live AMT-Based Stock Setups · Top {stockSetups.length} signals by confidence
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {stockSetups.map((setup, i) => (
                    <StockSetupCard key={setup.symbol} setup={setup} index={i} />
                  ))}
                </div>
                <p className="text-[10px] text-slate-600 text-center pt-2">
                  ⚠️ Setups derived from Volume Profile + VWAP AMT rules. Entry/SL/Target are indicative, not exact.
                  Not financial advice.
                </p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'risk' && (
          <motion.div key="risk" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {loading ? (
              <div className="py-20 flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin" />
                <p className="text-sm text-slate-500">Computing risk parameters...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-amber-400" />
                  <span className="text-xs font-semibold text-slate-400">
                    Dynamic Risk Rules · Calibrated for VIX {vix}% ({liveData?.vix_info?.label || '—'})
                  </span>
                </div>
                <RiskPanel guidelines={riskGuidelines} vix={vix} />
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'log' && (
          <motion.div key="log" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <TradeLog />
          </motion.div>
        )}

        {activeTab === 'tomorrow' && (
          <motion.div key="tomorrow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <NextDayPrediction />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
