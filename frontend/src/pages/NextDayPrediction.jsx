import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, ReferenceArea, Legend
} from 'recharts'
import {
  Calendar, TrendingUp, TrendingDown, Minus, AlertTriangle,
  ShieldAlert, Target, Layers, ChevronDown, ChevronUp,
  Clock, RefreshCw, BookOpen, Zap, ArrowUpRight, ArrowDownRight,
  Info
} from 'lucide-react'
import GlassCard from '../components/GlassCard'
import TermTooltip from '../components/TermTooltip'
import { getNextDayPrediction } from '../services/api'

// ─── Supported instruments list (mirrors backend) ────────────────────────────
const INSTRUMENTS = [
  { symbol: '^NSEI',        label: 'Nifty 50',      type: 'index' },
  { symbol: '^NSEBANK',     label: 'Bank Nifty',    type: 'index' },
  { symbol: 'RELIANCE.NS',  label: 'Reliance',      type: 'stock' },
  { symbol: 'TCS.NS',       label: 'TCS',           type: 'stock' },
  { symbol: 'HDFCBANK.NS',  label: 'HDFC Bank',     type: 'stock' },
  { symbol: 'INFY.NS',      label: 'Infosys',       type: 'stock' },
  { symbol: 'ICICIBANK.NS', label: 'ICICI Bank',    type: 'stock' },
  { symbol: 'AXISBANK.NS',  label: 'Axis Bank',     type: 'stock' },
  { symbol: 'KOTAKBANK.NS', label: 'Kotak Bank',    type: 'stock' },
  { symbol: 'WIPRO.NS',     label: 'Wipro',         type: 'stock' },
  { symbol: 'SBIN.NS',      label: 'SBI',           type: 'stock' },
  { symbol: 'BAJFINANCE.NS',label: 'Bajaj Finance', type: 'stock' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (n, dec = 2) =>
  n ? `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })}` : '—'

const BIAS_COLORS = {
  Bullish: { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', bar: '#10b981' },
  Bearish: { text: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/25',     bar: '#ef4444' },
  Neutral: { text: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-500/20',   bar: '#94a3b8' },
}

const SCENARIO_COLORS = {
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', text: 'text-emerald-400' },
  red:     { bg: 'bg-red-500/10',     border: 'border-red-500/25',     text: 'text-red-400'     },
  amber:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/25',   text: 'text-amber-400'   },
  orange:  { bg: 'bg-orange-500/10',  border: 'border-orange-500/25',  text: 'text-orange-400'  },
  slate:   { bg: 'bg-slate-500/10',   border: 'border-slate-500/20',   text: 'text-slate-400'   },
}

// ─── Custom Chart Tooltip ────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const d = payload[0]?.payload
  if (!d) return null
  return (
    <div className="bg-[#0A0A0F] border border-white/[0.08] rounded-xl p-3 text-xs shadow-2xl">
      <div className="text-amber-400 font-bold mb-2 flex items-center gap-1.5">
        <Clock size={11} />{label} IST
      </div>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Upper Band</span>
          <span className="text-slate-300 font-mono">{fmt(d.high, 0)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Mid (Expected)</span>
          <span className="text-amber-400 font-mono font-bold">{fmt(d.mid, 0)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Lower Band</span>
          <span className="text-slate-300 font-mono">{fmt(d.low, 0)}</span>
        </div>
      </div>
    </div>
  )
}

// ─── Intraday Chart ───────────────────────────────────────────────────────────
function IntradayChart({ data, predData, vah, val, poc, pdh, pdl, bias }) {
  if (!predData?.length) return null

  const biasColor = BIAS_COLORS[bias]?.bar || '#f5a623'

  // Compute chart Y domain with 2% padding
  const allVals = predData.flatMap(d => [d.high, d.low, vah, val, poc, pdh, pdl]).filter(Boolean)
  const minY = Math.min(...allVals) * 0.998
  const maxY = Math.max(...allVals) * 1.002

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-1.5 h-4 rounded-full bg-amber-400" />
        <span className="text-xs font-semibold text-slate-300">Predicted Intraday Scenario (9:15 AM → 3:30 PM)</span>
        <span className="text-[10px] text-slate-600 ml-auto">Shaded band = expected range. Center line = AMT bias path.</span>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={predData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="bandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={biasColor} stopOpacity={0.25} />
              <stop offset="100%" stopColor={biasColor} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="time"
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
          />
          <YAxis
            domain={[minY, maxY]}
            tickFormatter={v => `₹${(v / 1000).toFixed(v > 9999 ? 1 : 2)}${v > 9999 ? 'k' : ''}`}
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip content={<ChartTooltip />} />

          {/* Shaded band between high and low */}
          <Area
            dataKey="high"
            stroke="none"
            fill="url(#bandGrad)"
            isAnimationActive={false}
          />
          <Area
            dataKey="low"
            stroke="none"
            fill="#0A0A0F"
            isAnimationActive={false}
          />

          {/* Prior Day High */}
          {pdh > 0 && (
            <ReferenceLine
              y={pdh} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1}
              label={{ value: 'PDH', position: 'insideTopRight', fill: '#ef4444', fontSize: 9 }}
            />
          )}
          {/* Prior Day Low */}
          {pdl > 0 && (
            <ReferenceLine
              y={pdl} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1}
              label={{ value: 'PDL', position: 'insideBottomRight', fill: '#10b981', fontSize: 9 }}
            />
          )}
          {/* VAH */}
          {vah > 0 && (
            <ReferenceLine
              y={vah} stroke="#f59e0b" strokeDasharray="6 3" strokeWidth={1.5}
              label={{ value: 'VAH', position: 'insideTopRight', fill: '#f59e0b', fontSize: 9 }}
            />
          )}
          {/* VAL */}
          {val > 0 && (
            <ReferenceLine
              y={val} stroke="#f59e0b" strokeDasharray="6 3" strokeWidth={1.5}
              label={{ value: 'VAL', position: 'insideBottomRight', fill: '#f59e0b', fontSize: 9 }}
            />
          )}
          {/* POC */}
          {poc > 0 && (
            <ReferenceLine
              y={poc} stroke="#a78bfa" strokeDasharray="3 3" strokeWidth={1.5}
              label={{ value: 'POC', position: 'insideTopLeft', fill: '#a78bfa', fontSize: 9 }}
            />
          )}

          {/* Expected price path (mid) */}
          <Line
            dataKey="mid"
            stroke={biasColor}
            strokeWidth={2.5}
            dot={{ r: 3, fill: biasColor, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: biasColor }}
            isAnimationActive={true}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-2 justify-center text-[10px]">
        {[
          { color: biasColor,  label: 'AMT Scenario Path (Mid)' },
          { color: '#f59e0b',  label: 'VAH / VAL (Value Area)' },
          { color: '#a78bfa',  label: 'POC (Control)' },
          { color: '#ef4444',  label: 'PDH (Prior Day High)' },
          { color: '#10b981',  label: 'PDL (Prior Day Low)' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-4 h-0.5" style={{ background: color }} />
            <span className="text-slate-600">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Confidence Meter ─────────────────────────────────────────────────────────
function ConfidenceMeter({ confidence, noTrade }) {
  const color = noTrade || confidence < 45 ? '#ef4444'
    : confidence < 60 ? '#f97316'
    : confidence < 75 ? '#f59e0b'
    : '#10b981'

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-white/[0.05] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${confidence}%`, background: color }}
        />
      </div>
      <div className="text-sm font-bold" style={{ color }}>{confidence}%</div>
    </div>
  )
}

// ─── Session Timeline ─────────────────────────────────────────────────────────
function SessionTimeline({ notes }) {
  const [expanded, setExpanded] = useState(null)
  if (!notes?.length) return null

  const icons = ['🔔', '📊', '📈', '⏸', '🔄', '⚡']

  return (
    <div className="space-y-2">
      {notes.map((n, i) => (
        <motion.div
          key={n.time_window}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.06 }}
          className="border border-white/[0.06] rounded-xl overflow-hidden"
        >
          <button
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
            onClick={() => setExpanded(expanded === i ? null : i)}
          >
            <span className="text-base">{icons[i] || '🕐'}</span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-amber-400">{n.time_window}</span>
                <span className="text-[10px] text-slate-600">·</span>
                <span className="text-[11px] font-semibold text-slate-300">{n.label}</span>
              </div>
            </div>
            {expanded === i ? <ChevronUp size={13} className="text-slate-600" /> : <ChevronDown size={13} className="text-slate-600" />}
          </button>

          <AnimatePresence>
            {expanded === i && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-4 space-y-2 border-t border-white/[0.04] pt-3">
                  <p className="text-[11px] text-slate-400 leading-relaxed">{n.note}</p>
                  <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/10 rounded-lg p-2.5">
                    <Zap size={11} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-300/70 leading-relaxed">{n.action}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  )
}

// ─── Level Row ────────────────────────────────────────────────────────────────
function LevelRow({ label, value, tooltip, color = 'text-slate-300', mono = true }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/[0.04] last:border-0">
      <span className="text-[11px] text-slate-500">
        {tooltip ? <TermTooltip term={tooltip} showIcon={false}>{label}</TermTooltip> : label}
      </span>
      <span className={`text-[11px] font-semibold ${color} ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

// ─── No Trade Warning ─────────────────────────────────────────────────────────
function NoTradeWarning({ confidence, label }) {
  return (
    <GlassCard className="p-6 border border-orange-500/20 bg-orange-500/5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center flex-shrink-0">
          <ShieldAlert size={20} className="text-orange-400" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-orange-300 mb-1">
            ⚠️ No Clear Setup — Stay on Sidelines
          </h3>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            AMT analysis for <strong className="text-slate-200">{label}</strong> shows{' '}
            <strong className="text-orange-400">{confidence}% confidence</strong> — below the minimum threshold (45%).
            This means market structure is ambiguous and the risk of a wrong trade is high.
          </p>
          <div className="mt-3 space-y-1">
            {[
              'Do NOT force a trade — missing a session costs nothing',
              'Wait for price to clearly break above VAH or below VAL',
              'High-confidence setups come every few days — be patient',
            ].map(r => (
              <div key={r} className="flex items-start gap-2 text-[11px] text-slate-400">
                <span className="text-orange-400 font-bold flex-shrink-0">→</span>{r}
              </div>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function NextDayPrediction() {
  const [selectedSymbol, setSelectedSymbol] = useState('^NSEI')
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [activeSection, setActiveSection] = useState('overview')

  const fetchPrediction = useCallback(async (sym) => {
    setLoading(true)
    setError(null)
    setPrediction(null)
    try {
      const res = await getNextDayPrediction(sym)
      setPrediction(res.data)
    } catch (e) {
      setError('Could not generate prediction. Ensure backend is running and try during market hours for live data.')
    }
    setLoading(false)
  }, [])

  const handleSelect = (sym) => {
    setSelectedSymbol(sym)
    fetchPrediction(sym)
  }

  // Derived from prediction
  const p = prediction
  const bias = p?.bias || 'Neutral'
  const biasCls = BIAS_COLORS[bias] || BIAS_COLORS.Neutral
  const scenarioCls = SCENARIO_COLORS[p?.scenario?.color] || SCENARIO_COLORS.amber
  const BiasIcon = bias === 'Bullish' ? TrendingUp : bias === 'Bearish' ? TrendingDown : Minus

  const SECTIONS = [
    { key: 'overview',  label: 'Overview',       icon: Zap },
    { key: 'chart',     label: 'Intraday Chart',  icon: TrendingUp },
    { key: 'levels',    label: 'Key Levels',      icon: Target },
    { key: 'timeline',  label: 'Session Plan',    icon: Clock },
    { key: 'option',    label: 'Option Trade',    icon: Layers },
  ]

  return (
    <div className="space-y-5">
      {/* ─── Disclaimer Banner ─────────────────────────────────────────────── */}
      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-500/5 border border-red-500/15">
        <AlertTriangle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-slate-500 leading-relaxed">
          <strong className="text-red-400">Important Disclaimer:</strong> All predictions are AMT rule-based analysis only —
          NOT financial advice. Past price structure does not guarantee future movement.
          Always use stop-losses. Never risk more than you can afford to lose.
          Entry/Stop/Target values are indicative zones, not exact prices.
        </p>
      </div>

      {/* ─── Instrument Selector ───────────────────────────────────────────── */}
      <GlassCard className="p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar size={15} className="text-amber-400" />
            <span className="text-sm font-bold text-slate-200">Tomorrow's Session Plan</span>
            {p && <span className="text-[10px] text-slate-600">· {p.session_date}</span>}
          </div>

          <div className="flex-1 flex flex-wrap gap-2">
            {INSTRUMENTS.map(inst => (
              <button
                key={inst.symbol}
                onClick={() => handleSelect(inst.symbol)}
                className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-all duration-150
                  ${selectedSymbol === inst.symbol
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-500 hover:text-slate-300 hover:border-white/[0.12]'
                  }`}
              >
                {inst.label}
                {inst.type === 'index' && <span className="ml-1 text-[9px] text-slate-600">IDX</span>}
              </button>
            ))}
          </div>

          {p && (
            <button
              onClick={() => fetchPrediction(selectedSymbol)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-amber-400 transition-colors px-2 py-1.5 rounded-lg border border-white/[0.06] hover:border-amber-500/30"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          )}
        </div>
      </GlassCard>

      {/* ─── Loading State ──────────────────────────────────────────────────── */}
      {loading && (
        <div className="py-16 flex flex-col items-center gap-4">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 border-2 border-amber-500/20 rounded-full" />
            <div className="absolute inset-0 border-2 border-t-amber-400 rounded-full animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-300">Analyzing market structure…</p>
            <p className="text-xs text-slate-600 mt-1">Fetching prior day data, computing volume profile, applying AMT scenarios</p>
          </div>
        </div>
      )}

      {/* ─── Error ─────────────────────────────────────────────────────────── */}
      {error && !loading && (
        <GlassCard className="p-6 border border-red-500/20">
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertTriangle size={16} />
            {error}
          </div>
        </GlassCard>
      )}

      {/* ─── Empty State ───────────────────────────────────────────────────── */}
      {!loading && !prediction && !error && (
        <GlassCard className="p-12 text-center">
          <Calendar size={32} className="text-slate-700 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-400 mb-1">Select an instrument above</p>
          <p className="text-xs text-slate-600">
            The engine will analyze prior day structure, volume profile, and AMT signals
            to generate tomorrow's intraday prediction.
          </p>
        </GlassCard>
      )}

      {/* ─── Prediction Output ──────────────────────────────────────────────── */}
      {!loading && prediction && (
        <motion.div
          key={selectedSymbol}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* ── Summary Header Card ─────────────────────────────────────────── */}
          <GlassCard className={`p-5 border ${biasCls.border}`}>
            <div className="flex flex-col md:flex-row md:items-start gap-4">
              {/* Bias + instrument */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className={`w-12 h-12 rounded-xl ${biasCls.bg} flex items-center justify-center`}>
                  <BiasIcon size={22} className={biasCls.text} />
                </div>
                <div>
                  <div className="text-[10px] text-slate-600 uppercase tracking-wider">{p.label}</div>
                  <div className={`text-xl font-black ${biasCls.text}`}>{bias}</div>
                  <div className="text-[10px] text-slate-500">AMT Bias · {p.session_date}</div>
                </div>
              </div>

              {/* Divider */}
              <div className="hidden md:block w-px bg-white/[0.06] mx-2" />

              {/* Summary + confidence */}
              <div className="flex-1">
                <p className="text-[11px] text-slate-400 leading-relaxed mb-3">{p.summary}</p>
                <div className="flex items-center gap-3">
                  <div className="text-[10px] text-slate-600 flex-shrink-0">Confidence</div>
                  <div className="flex-1">
                    <ConfidenceMeter confidence={p.confidence} noTrade={p.no_trade} />
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-600">
                  <span>VIX {p.vix}%</span>
                  <span>·</span>
                  <span>{p.trend} ({p.trend_strength}%)</span>
                  <span>·</span>
                  <span>ATR ₹{p.atr?.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* ── No Trade Warning (if applicable) ───────────────────────────── */}
          {p.no_trade && <NoTradeWarning confidence={p.confidence} label={p.label} />}

          {/* ── Sub-section Tabs ────────────────────────────────────────────── */}
          {!p.no_trade && (
            <>
              <div className="flex gap-1 bg-white/[0.02] border border-white/[0.06] p-1 rounded-xl overflow-x-auto">
                {SECTIONS.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setActiveSection(key)}
                    className={`flex-shrink-0 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-[11px] font-semibold transition-all
                      ${activeSection === key
                        ? 'bg-amber-500/15 border border-amber-500/25 text-amber-400'
                        : 'text-slate-500 hover:text-slate-300'
                      }`}
                  >
                    <Icon size={12} />{label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">

                {/* ══ OVERVIEW TAB ══════════════════════════════════════════════ */}
                {activeSection === 'overview' && (
                  <motion.div key="overview" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">

                    {/* Scenario card */}
                    <GlassCard className={`p-4 border ${scenarioCls.border}`}>
                      <div className="flex items-start gap-3">
                        <div className={`px-2.5 py-1 rounded-lg ${scenarioCls.bg} border ${scenarioCls.border} flex-shrink-0`}>
                          <span className={`text-[10px] font-black ${scenarioCls.text} uppercase tracking-wide`}>
                            {p.scenario?.label}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-600">{p.scenario?.bias_label}</div>
                      </div>
                      <p className="mt-3 text-[11px] text-slate-400 leading-relaxed">{p.scenario?.description}</p>
                      <div className="mt-3 p-2.5 bg-white/[0.02] rounded-lg border border-white/[0.04]">
                        <div className="text-[9px] text-amber-500 font-semibold uppercase tracking-wider mb-1">What to Watch at the Open</div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{p.scenario?.opening_behavior}</p>
                      </div>
                      <div className="mt-2 p-2.5 bg-red-500/5 rounded-lg border border-red-500/10">
                        <div className="text-[9px] text-red-500 font-semibold uppercase tracking-wider mb-1">❌ Invalidation (Exit immediately if…)</div>
                        <p className="text-[11px] text-red-400/80 leading-relaxed">{p.scenario?.invalidation}</p>
                      </div>
                    </GlassCard>

                    {/* Trade zones side by side */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Entry Zone */}
                      <GlassCard className="p-4 border border-amber-500/20">
                        <div className="text-[9px] text-amber-500 font-bold uppercase tracking-wider mb-2">Entry Zone</div>
                        <div className="text-center py-2">
                          <div className="text-lg font-black text-amber-400 font-mono">
                            {fmt(p.entry_zone?.low, 0)}
                          </div>
                          <div className="text-[10px] text-slate-600">to</div>
                          <div className="text-lg font-black text-amber-400 font-mono">
                            {fmt(p.entry_zone?.high, 0)}
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-600 text-center">{p.scenario?.first_entry_zone}</p>
                      </GlassCard>

                      {/* Stop Zone */}
                      <GlassCard className="p-4 border border-red-500/20">
                        <div className="text-[9px] text-red-500 font-bold uppercase tracking-wider mb-2">
                          <TermTooltip term="Stop Loss (SL)" showIcon={false}>Stop Loss Zone</TermTooltip>
                        </div>
                        <div className="text-center py-2">
                          <div className="text-lg font-black text-red-400 font-mono">
                            {fmt(p.stop_zone?.low, 0)}
                          </div>
                          <div className="text-[10px] text-slate-600">to</div>
                          <div className="text-lg font-black text-red-400 font-mono">
                            {fmt(p.stop_zone?.high, 0)}
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-600 text-center">Exit if price closes here</p>
                      </GlassCard>

                      {/* Targets */}
                      <GlassCard className="p-4 border border-emerald-500/20">
                        <div className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider mb-2">Target Zones</div>
                        <div className="space-y-2 py-1">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500">Target 1</span>
                            <span className="text-sm font-black text-emerald-400 font-mono">{fmt(p.target_1, 0)}</span>
                          </div>
                          <div className="h-px bg-white/[0.04]" />
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500">Target 2</span>
                            <span className="text-sm font-black text-emerald-300 font-mono">{fmt(p.target_2, 0)}</span>
                          </div>
                          <div className="h-px bg-white/[0.04]" />
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500">Risk:Reward</span>
                            <span className="text-sm font-black text-slate-300">1:{p.rr_ratio}</span>
                          </div>
                        </div>
                      </GlassCard>
                    </div>
                  </motion.div>
                )}

                {/* ══ CHART TAB ════════════════════════════════════════════════ */}
                {activeSection === 'chart' && (
                  <motion.div key="chart" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <GlassCard className="p-5">
                      <IntradayChart
                        predData={p.intraday_path}
                        vah={p.value_area?.vah}
                        val={p.value_area?.val}
                        poc={p.value_area?.poc}
                        pdh={p.prior_day?.high}
                        pdl={p.prior_day?.low}
                        bias={bias}
                      />

                      {/* Prior day summary under chart */}
                      <div className="mt-5 pt-4 border-t border-white/[0.06] grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
                        {[
                          { label: 'PDH', value: fmt(p.prior_day?.high, 0), color: 'text-red-400' },
                          { label: 'PDVAH', value: fmt(p.value_area?.vah, 0), color: 'text-amber-400' },
                          { label: 'PDPOC', value: fmt(p.value_area?.poc, 0), color: 'text-purple-400' },
                          { label: 'PDVAL', value: fmt(p.value_area?.val, 0), color: 'text-amber-400' },
                          { label: 'PDL', value: fmt(p.prior_day?.low, 0), color: 'text-emerald-400' },
                        ].map(({ label, value, color }) => (
                          <div key={label} className="bg-white/[0.02] rounded-lg p-2">
                            <div className="text-[9px] text-slate-600 uppercase tracking-wider mb-1">{label}</div>
                            <div className={`text-sm font-bold font-mono ${color}`}>{value}</div>
                          </div>
                        ))}
                      </div>
                    </GlassCard>
                  </motion.div>
                )}

                {/* ══ KEY LEVELS TAB ═══════════════════════════════════════════ */}
                {activeSection === 'levels' && (
                  <motion.div key="levels" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <GlassCard className="p-4">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-3">Prior Day Structure</div>
                      <LevelRow label="Prior Day High (PDH)" value={fmt(p.prior_day?.high, 0)} color="text-red-400" tooltip="PDH (Prior Day High)" />
                      <LevelRow label="Prior Day Low (PDL)" value={fmt(p.prior_day?.low, 0)} color="text-emerald-400" tooltip="PDL (Prior Day Low)" />
                      <LevelRow label="Prior Day Close" value={fmt(p.prior_day?.close, 0)} color="text-slate-300" />
                      <LevelRow label="Prior Day Open" value={fmt(p.prior_day?.open, 0)} color="text-slate-400" />
                    </GlassCard>

                    <GlassCard className="p-4">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-3">Volume Profile</div>
                      <LevelRow label="Value Area High (PDVAH)" value={fmt(p.value_area?.vah, 0)} color="text-amber-400" tooltip="VAH (Value Area High)" />
                      <LevelRow label="Point of Control (POC)" value={fmt(p.value_area?.poc, 0)} color="text-purple-400" tooltip="POC (Point of Control)" />
                      <LevelRow label="Value Area Low (PDVAL)" value={fmt(p.value_area?.val, 0)} color="text-amber-400" tooltip="VAL (Value Area Low)" />
                    </GlassCard>

                    <GlassCard className="p-4">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-3">Session References</div>
                      <LevelRow label="Current Price" value={fmt(p.current_price, 0)} color="text-slate-200" />
                      <LevelRow label="Estimated Open" value={fmt(p.estimated_open, 0)} color="text-amber-300" />
                      <LevelRow label="20-Day VWAP" value={fmt(p.vwap, 0)} color="text-blue-400" tooltip="VWAP (Volume Weighted Average Price)" />
                      <LevelRow label="ATR (14-day)" value={fmt(p.atr, 0)} color="text-slate-400" tooltip="ATR (Average True Range)" />
                    </GlassCard>

                    <GlassCard className="p-4">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mb-3">Trade Plan</div>
                      <LevelRow label="Entry Zone" value={`${fmt(p.entry_zone?.low, 0)} – ${fmt(p.entry_zone?.high, 0)}`} color="text-amber-400" />
                      <LevelRow label="Stop Zone" value={`${fmt(p.stop_zone?.low, 0)} – ${fmt(p.stop_zone?.high, 0)}`} color="text-red-400" />
                      <LevelRow label="Target 1" value={fmt(p.target_1, 0)} color="text-emerald-400" />
                      <LevelRow label="Target 2" value={fmt(p.target_2, 0)} color="text-emerald-300" />
                      <LevelRow label="Risk : Reward" value={`1 : ${p.rr_ratio}`} color="text-slate-200" mono={false} />
                    </GlassCard>
                  </motion.div>
                )}

                {/* ══ SESSION TIMELINE TAB ════════════════════════════════════ */}
                {activeSection === 'timeline' && (
                  <motion.div key="timeline" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <div className="mb-4 p-3 rounded-lg bg-blue-500/5 border border-blue-500/10 flex items-start gap-2">
                      <Info size={13} className="text-blue-400 flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Click each time window to see what to watch for and what action to take during that specific period.
                        Trading is a waiting game — most professionals are inactive 60–70% of the session.
                      </p>
                    </div>
                    <SessionTimeline notes={p.session_notes} />
                  </motion.div>
                )}

                {/* ══ OPTION TAB ══════════════════════════════════════════════ */}
                {activeSection === 'option' && (
                  <motion.div key="option" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                    {p.option_strategy && (
                      <>
                        <GlassCard className={`p-5 border ${biasCls.border}`}>
                          <div className="flex items-start gap-3 mb-4">
                            <div className={`w-10 h-10 rounded-xl ${biasCls.bg} flex items-center justify-center flex-shrink-0`}>
                              <Layers size={18} className={biasCls.text} />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-slate-100">{p.option_strategy.name}</div>
                              <div className={`mt-0.5 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg inline-block ${biasCls.bg} border ${biasCls.border} ${biasCls.text}`}>
                                📋 {p.option_strategy.action}
                              </div>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-400 leading-relaxed mb-4">{p.option_strategy.rationale}</p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="bg-white/[0.02] rounded-lg p-3">
                              <div className="text-[9px] text-amber-500 font-semibold uppercase tracking-wider mb-1">Best Entry Time</div>
                              <p className="text-[11px] text-slate-300 leading-relaxed">{p.option_strategy.best_entry_time}</p>
                            </div>
                            <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3">
                              <div className="text-[9px] text-red-500 font-semibold uppercase tracking-wider mb-1">Exit Condition</div>
                              <p className="text-[11px] text-slate-300 leading-relaxed">{p.option_strategy.exit}</p>
                            </div>
                            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-3">
                              <div className="text-[9px] text-emerald-500 font-semibold uppercase tracking-wider mb-1">Max Risk</div>
                              <p className="text-[11px] text-slate-300 leading-relaxed">{p.option_strategy.risk}</p>
                            </div>
                          </div>
                        </GlassCard>

                        {/* Options safety rules */}
                        <GlassCard className="p-4 border border-amber-500/10">
                          <div className="flex items-center gap-2 mb-3">
                            <ShieldAlert size={14} className="text-amber-400" />
                            <span className="text-xs font-semibold text-slate-300">Option Safety Rules (Read Before Trading)</span>
                          </div>
                          <ul className="space-y-2">
                            {[
                              'Never buy options in the last 30 minutes of the session — Theta decay is fastest then',
                              'Use a maximum of 1–2 lots for intraday option trades — never over-leverage',
                              'If your option loses 40% of its value → exit immediately regardless of the thesis',
                              'Do NOT hold naked short options overnight — unlimited risk',
                              `With current VIX at ${p.vix}%, ${p.vix > 18 ? 'option premiums are expensive — buying options is costlier than usual' : 'option premiums are reasonable — buying is OK'}`,
                            ].map((rule, i) => (
                              <li key={i} className="flex items-start gap-2 text-[11px] text-slate-400">
                                <span className="text-amber-400 font-bold flex-shrink-0">{i + 1}.</span>
                                {rule}
                              </li>
                            ))}
                          </ul>
                        </GlassCard>
                      </>
                    )}
                  </motion.div>
                )}

              </AnimatePresence>
            </>
          )}

          {/* ── Always show session timeline even for no-trade ──────────────── */}
          {p.no_trade && p.session_notes?.length > 0 && (
            <GlassCard className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock size={14} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-400">Session Reference (Watch Only)</span>
              </div>
              <SessionTimeline notes={p.session_notes} />
            </GlassCard>
          )}

        </motion.div>
      )}
    </div>
  )
}
