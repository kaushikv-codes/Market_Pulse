import { useState, useEffect, useRef } from 'react'
import { createChart, ColorType, CrosshairMode, CandlestickSeries, HistogramSeries } from 'lightweight-charts'
import { motion } from 'framer-motion'
import { BarChart2, RefreshCw } from 'lucide-react'
import GlassCard from '../components/GlassCard'
import { getCandleData, getVolumeProfile } from '../services/api'

const INSTRUMENTS = [
  { label: 'Nifty 50', symbol: '^NSEI' },
  { label: 'Bank Nifty', symbol: '^NSEBANK' },
  { label: 'Reliance', symbol: 'RELIANCE.NS' },
  { label: 'TCS', symbol: 'TCS.NS' },
  { label: 'HDFC Bank', symbol: 'HDFCBANK.NS' },
  { label: 'Infosys', symbol: 'INFY.NS' },
  { label: 'ICICI Bank', symbol: 'ICICIBANK.NS' },
]

const TIMEFRAMES = ['5m', '15m', '1h', '1d']

function formatPrice(p) {
  return p ? `₹${Number(p).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'
}

export default function Charts() {
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const candleSeriesRef = useRef(null)
  const volSeriesRef = useRef(null)

  const [selectedSymbol, setSelectedSymbol] = useState(INSTRUMENTS[0])
  const [selectedTf, setSelectedTf] = useState('15m')
  const [vp, setVp] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Init chart
  useEffect(() => {
    if (!chartContainerRef.current) return

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.03)' },
        horzLines: { color: 'rgba(255,255,255,0.03)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: 'rgba(245,166,35,0.4)', width: 1, style: 3 },
        horzLine: { color: 'rgba(245,166,35,0.4)', width: 1, style: 3 },
      },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.06)' },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.06)',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#34d399',
      downColor: '#f87171',
      borderUpColor: '#34d399',
      borderDownColor: '#f87171',
      wickUpColor: '#34d399',
      wickDownColor: '#f87171',
    })

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: 'rgba(245,166,35,0.15)',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volSeriesRef.current = volumeSeries

    const observer = new ResizeObserver(() => {
      chart.applyOptions({
        width: chartContainerRef.current?.clientWidth || 600,
        height: chartContainerRef.current?.clientHeight || 400,
      })
    })
    observer.observe(chartContainerRef.current)

    return () => {
      observer.disconnect()
      chart.remove()
    }
  }, [])

  // Fetch & update data
  useEffect(() => {
    const fetchChartData = async () => {
      if (!candleSeriesRef.current) return
      setLoading(true)
      setError(null)
      try {
        const [candleRes, vpRes] = await Promise.allSettled([
          getCandleData(selectedSymbol.symbol, selectedTf),
          getVolumeProfile(selectedSymbol.symbol),
        ])

        if (candleRes.status === 'fulfilled') {
          const candles = candleRes.value.data.candles || []
          candleSeriesRef.current.setData(candles)
          volSeriesRef.current.setData(
            candles.map(c => ({
              time: c.time,
              value: c.volume,
              color: c.close >= c.open ? 'rgba(52,211,153,0.25)' : 'rgba(248,113,113,0.25)',
            }))
          )
          chartRef.current?.timeScale().fitContent()
        } else {
          setError('Chart data unavailable. The market may be closed or the symbol is invalid.')
        }

        if (vpRes.status === 'fulfilled') {
          setVp(vpRes.value.data)
          // Draw volume profile reference lines
          const vpData = vpRes.value.data
          if (vpData.poc > 0) {
            // POC line - amber
            candleSeriesRef.current.createPriceLine({
              price: vpData.poc,
              color: '#F5A623',
              lineWidth: 1,
              lineStyle: 0,
              axisLabelVisible: true,
              title: 'POC',
            })
          }
          if (vpData.vah > 0) {
            candleSeriesRef.current.createPriceLine({
              price: vpData.vah,
              color: '#34d399',
              lineWidth: 1,
              lineStyle: 2,
              axisLabelVisible: true,
              title: 'VAH',
            })
          }
          if (vpData.val > 0) {
            candleSeriesRef.current.createPriceLine({
              price: vpData.val,
              color: '#f87171',
              lineWidth: 1,
              lineStyle: 2,
              axisLabelVisible: true,
              title: 'VAL',
            })
          }
        }
      } catch (e) {
        setError('Failed to load chart data.')
        console.error(e)
      } finally {
        setLoading(false)
      }
    }

    fetchChartData()
  }, [selectedSymbol, selectedTf])

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
          <BarChart2 size={20} className="text-amber-400" />
          Real-Time Charts
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">Volume Profile — POC · VAH · VAL overlaid</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 mb-5">
        {/* Instrument selector */}
        <div className="flex flex-wrap gap-1.5">
          {INSTRUMENTS.map(inst => (
            <button
              key={inst.symbol}
              onClick={() => setSelectedSymbol(inst)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
                ${selectedSymbol.symbol === inst.symbol
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-500 border border-white/5 hover:border-white/10 hover:text-slate-300'
                }`}
            >
              {inst.label}
            </button>
          ))}
        </div>

        {/* Timeframe */}
        <div className="flex gap-1.5 ml-auto">
          {TIMEFRAMES.map(tf => (
            <button
              key={tf}
              onClick={() => setSelectedTf(tf)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
                ${selectedTf === tf
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'text-slate-500 border border-white/5 hover:text-slate-300 hover:border-white/10'
                }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* Chart */}
        <GlassCard className="xl:col-span-3 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-semibold text-slate-200">{selectedSymbol.label}</span>
              <span className="text-xs text-slate-600 ml-2">{selectedTf} · Volume Profile</span>
            </div>
            {loading && <RefreshCw size={14} className="animate-spin text-amber-400" />}
          </div>

          {error ? (
            <div className="flex items-center justify-center h-80 text-center">
              <div>
                <div className="text-slate-600 text-sm mb-2">📊 Chart Unavailable</div>
                <div className="text-slate-700 text-xs max-w-xs">{error}</div>
              </div>
            </div>
          ) : (
            <div ref={chartContainerRef} className="w-full h-80 lg:h-[440px]" />
          )}
        </GlassCard>

        {/* Volume Profile Panel */}
        <div className="flex flex-col gap-4">
          <GlassCard amber className="p-5">
            <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-4">Volume Profile</h3>
            {vp ? (
              <div className="space-y-4">
                <VPLevel label="VAH" value={vp.vah} color="text-positive" desc="Value Area High" />
                <VPLevel label="POC" value={vp.poc} color="text-amber-400" desc="Point of Control" highlight />
                <VPLevel label="VAL" value={vp.val} color="text-negative" desc="Value Area Low" />
              </div>
            ) : (
              <div className="space-y-3">
                {['VAH', 'POC', 'VAL'].map(l => (
                  <div key={l} className="skeleton h-10 rounded-lg" />
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">How to Read</h3>
            <div className="space-y-2 text-[11px] text-slate-600 leading-relaxed">
              <p><span className="text-amber-400 font-medium">POC</span> — Highest volume price. Strong magnet level.</p>
              <p><span className="text-positive font-medium">VAH</span> — Top of 70% value area. Resistance zone.</p>
              <p><span className="text-negative font-medium">VAL</span> — Bottom of value area. Support zone.</p>
              <p className="pt-2 border-t border-white/5">Price above VAH = bullish breakout.<br/>Price below VAL = bearish breakdown.</p>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}

function VPLevel({ label, value, color, desc, highlight }) {
  return (
    <div className={`rounded-lg p-3 ${highlight ? 'bg-amber-500/5 border border-amber-500/15' : 'bg-white/[0.03]'}`}>
      <div className="flex justify-between items-center">
        <span className={`text-xs font-bold ${color}`}>{label}</span>
        <span className={`text-sm font-mono font-semibold ${color}`}>
          {value > 0 ? `₹${Number(value).toLocaleString('en-IN')}` : '—'}
        </span>
      </div>
      <div className="text-[10px] text-slate-600 mt-0.5">{desc}</div>
    </div>
  )
}
