import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

/**
 * Signal badge for Bullish / Bearish / Neutral.
 * Size: 'sm' | 'md' | 'lg'
 */
export default function SignalBadge({ direction, confidence, size = 'md' }) {
  const config = {
    Bullish: {
      className: 'badge-bullish',
      Icon: TrendingUp,
      color: 'text-emerald-400',
    },
    Bearish: {
      className: 'badge-bearish',
      Icon: TrendingDown,
      color: 'text-red-400',
    },
    Neutral: {
      className: 'badge-neutral',
      Icon: Minus,
      color: 'text-slate-400',
    },
  }

  const cfg = config[direction] || config.Neutral
  const { Icon } = cfg

  const sizeClass = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-0.5 gap-1.5',
    lg: 'text-sm px-3 py-1 gap-2',
  }[size]

  return (
    <span className={`inline-flex items-center rounded-full font-medium border ${cfg.className} ${sizeClass}`}>
      <Icon size={size === 'lg' ? 14 : 12} />
      {direction}
      {confidence !== undefined && (
        <span className="ml-1 opacity-70">{confidence}%</span>
      )}
    </span>
  )
}
