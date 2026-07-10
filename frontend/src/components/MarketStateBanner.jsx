import { useMarketState } from '../hooks/useMarketState'

export default function MarketStateBanner() {
  const { status, label, istTime, istDate } = useMarketState()

  const config = {
    live: {
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      dot: 'bg-emerald-400',
      text: 'text-emerald-400',
      glow: 'shadow-[0_0_12px_rgba(52,211,153,0.2)]',
    },
    'pre-market': {
      bg: 'bg-amber-500/10 border-amber-500/20',
      dot: 'bg-amber-400',
      text: 'text-amber-400',
      glow: 'shadow-[0_0_12px_rgba(245,166,35,0.2)]',
    },
    closed: {
      bg: 'bg-slate-500/10 border-slate-500/20',
      dot: 'bg-slate-500',
      text: 'text-slate-400',
      glow: '',
    },
  }

  const c = config[status] || config.closed

  return (
    <div className={`flex items-center gap-3 px-3 py-1.5 rounded-lg border text-xs ${c.bg} ${c.glow}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot} ${status === 'live' ? 'live-dot' : ''}`} />
      <span className={`font-medium ${c.text}`}>{label}</span>
      <span className="text-slate-600">·</span>
      <span className="text-slate-500 font-mono">{istTime}</span>
      <span className="text-slate-600 hidden sm:inline">·</span>
      <span className="text-slate-600 hidden sm:inline">{istDate}</span>
    </div>
  )
}
