import { NavLink } from 'react-router-dom'
import {
  Activity, BarChart2, TrendingUp, Target, PieChart,
  Zap, Layers, BookOpen
} from 'lucide-react'
import MarketStateBanner from './MarketStateBanner'

const NAV_ITEMS = [
  { to: '/', icon: Activity, label: 'Live Feed', end: true },
  { to: '/charts', icon: BarChart2, label: 'Charts' },
  { to: '/predictions', icon: TrendingUp, label: 'Predictions' },
  { to: '/options', icon: Layers, label: 'Option Chain' },
  { to: '/strategy', icon: Target, label: 'Strategy & Risk' },
  { to: '/sectors', icon: PieChart, label: 'Sectors' },
  { to: '/learn', icon: BookOpen, label: 'Learn Terms' },
]

function NavItem({ to, icon: Icon, label, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all duration-200 group
        ${isActive
          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.04]'
        }`
      }
    >
      <Icon size={18} className="flex-shrink-0" />
      <span className="font-medium">{label}</span>
    </NavLink>
  )
}

// ─── Desktop Sidebar ────────────────────────────────────────────────────────
export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-60 min-h-screen bg-[#0D0D15] border-r border-white/[0.06] p-4 gap-2 fixed left-0 top-0 z-40">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-2 py-4 mb-2">
        <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
          <Zap size={16} className="text-amber-400" />
        </div>
        <div>
          <div className="text-sm font-semibold text-gold">MarketPulse</div>
          <div className="text-[10px] text-slate-600">NSE · BSE Intelligence</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1 flex-1">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>

      <div className="pt-4 border-t border-white/[0.06]">
        <MarketStateBanner />
        <p className="text-[10px] text-slate-700 mt-3 px-1 leading-relaxed">
          AMT rule-based signals only. Not financial advice. Trading involves risk.
        </p>
      </div>
    </aside>
  )
}

// ─── Mobile Bottom Nav ──────────────────────────────────────────────────────
export function BottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0D15]/95 backdrop-blur-md border-t border-white/[0.08]">
      <div className="flex items-center justify-around px-2 py-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200
              ${isActive ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'}`
            }
          >
            <Icon size={20} />
            <span className="text-[10px] font-medium">{label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
