import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Search, ChevronDown, ChevronUp,
  Lightbulb, TrendingUp, BarChart2, Layers,
  Activity, ShoppingCart, Globe, X
} from 'lucide-react'
import GlassCard from '../components/GlassCard'
import { GLOSSARY, CATEGORIES, searchGlossary } from '../data/glossary'

const CATEGORY_ICONS = {
  'F&O Basics': Layers,
  'Option Greeks': TrendingUp,
  'Market Indicators': Activity,
  'Volume Profile & AMT': BarChart2,
  'Indices & Markets': Globe,
  'Order & Trade Terms': ShoppingCart,
}

const CATEGORY_COLORS = {
  'F&O Basics': 'amber',
  'Option Greeks': 'emerald',
  'Market Indicators': 'blue',
  'Volume Profile & AMT': 'purple',
  'Indices & Markets': 'orange',
  'Order & Trade Terms': 'red',
}

const COLOR_CLASSES = {
  amber:  { bg: 'bg-amber-500/10',  border: 'border-amber-500/25',  text: 'text-amber-400',  badge: 'bg-amber-500/15 text-amber-400 border-amber-500/25' },
  emerald:{ bg: 'bg-emerald-500/10',border: 'border-emerald-500/25',text: 'text-emerald-400',badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
  blue:   { bg: 'bg-blue-500/10',   border: 'border-blue-500/25',   text: 'text-blue-400',   badge: 'bg-blue-500/15 text-blue-400 border-blue-500/25' },
  purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/25', text: 'text-purple-400', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/25' },
  orange: { bg: 'bg-orange-500/10', border: 'border-orange-500/25', text: 'text-orange-400', badge: 'bg-orange-500/15 text-orange-400 border-orange-500/25' },
  red:    { bg: 'bg-red-500/10',    border: 'border-red-500/25',    text: 'text-red-400',    badge: 'bg-red-500/15 text-red-400 border-red-500/25' },
}

// A single glossary card
function GlossaryCard({ entry, index, isExpanded, onToggle }) {
  const color = CATEGORY_COLORS[entry.category] || 'amber'
  const cc = COLOR_CLASSES[color]
  const Icon = CATEGORY_ICONS[entry.category] || BookOpen

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.25 }}
    >
      <GlassCard
        className={`border transition-all duration-200 ${cc.border} hover:bg-white/[0.02] cursor-pointer`}
        onClick={onToggle}
      >
        <div className="p-4">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className={`w-8 h-8 rounded-lg ${cc.bg} flex-shrink-0 flex items-center justify-center`}>
                <Icon size={15} className={cc.text} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-100 leading-tight">{entry.term}</h3>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold mt-0.5 inline-block ${cc.badge}`}>
                  {entry.category}
                </span>
              </div>
            </div>

            <button className={`flex-shrink-0 p-1.5 rounded-lg ${cc.bg} ${cc.text} transition-transform`}>
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Short Definition — always visible */}
          <p className="text-xs text-slate-400 leading-relaxed pl-10">
            {entry.shortDef}
          </p>

          {/* Expanded Plain English */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className={`mt-3 p-3 rounded-lg ${cc.bg} border ${cc.border} pl-10 ml-0`}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lightbulb size={12} className={cc.text} />
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${cc.text}`}>
                      Plain English Explanation
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {entry.plainEnglish}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </GlassCard>
    </motion.div>
  )
}

export default function Learn() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [expandedTerms, setExpandedTerms] = useState(new Set())
  const [expandAll, setExpandAll] = useState(false)

  // Filtered results
  const results = useMemo(() => {
    let filtered = searchGlossary(query)
    if (activeCategory !== 'All') {
      filtered = filtered.filter(e => e.category === activeCategory)
    }
    return filtered
  }, [query, activeCategory])

  const toggleTerm = (term) => {
    setExpandedTerms(prev => {
      const next = new Set(prev)
      if (next.has(term)) next.delete(term)
      else next.add(term)
      return next
    })
  }

  const handleExpandAll = () => {
    if (expandAll) {
      setExpandedTerms(new Set())
    } else {
      setExpandedTerms(new Set(results.map(e => e.term)))
    }
    setExpandAll(prev => !prev)
  }

  // Group results by category for the "All" view
  const grouped = useMemo(() => {
    if (activeCategory !== 'All') return null
    return CATEGORIES.reduce((acc, cat) => {
      const items = results.filter(e => e.category === cat)
      if (items.length > 0) acc[cat] = items
      return acc
    }, {})
  }, [results, activeCategory])

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <BookOpen className="text-amber-400" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100">Learn Financial Terms</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Plain-English explanations of {GLOSSARY.length} terms across F&O, Charts, and Market Structure
            </p>
          </div>
        </div>

        {/* Stat pills */}
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-white/[0.03] border border-white/[0.06] px-3 py-2 rounded-lg">
            <BookOpen size={13} className="text-amber-400" />
            <span className="font-semibold text-slate-200">{GLOSSARY.length}</span>
            Terms
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-white/[0.03] border border-white/[0.06] px-3 py-2 rounded-lg">
            <Layers size={13} className="text-amber-400" />
            <span className="font-semibold text-slate-200">{CATEGORIES.length}</span>
            Categories
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-2xl">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: Delta, PCR, Max Pain, POC, Theta..."
          className="w-full bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.14] focus:border-amber-500/40 text-slate-200 placeholder-slate-600 text-sm rounded-xl pl-10 pr-10 py-3 outline-none transition-colors font-medium"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 flex-wrap">
        {['All', ...CATEGORIES].map((cat) => {
          const isActive = activeCategory === cat
          const color = CATEGORY_COLORS[cat] || 'amber'
          const cc = COLOR_CLASSES[color]
          const Icon = CATEGORY_ICONS[cat] || BookOpen
          const count = cat === 'All'
            ? results.length
            : results.filter(e => e.category === cat).length

          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border
                ${isActive
                  ? cat === 'All'
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                    : `${cc.bg} ${cc.border} ${cc.text}`
                  : 'bg-white/[0.03] border-white/[0.07] text-slate-500 hover:text-slate-300 hover:border-white/[0.14]'
                }
              `}
            >
              {cat !== 'All' && <Icon size={12} />}
              {cat}
              <span className={`text-[10px] font-semibold px-1 py-0.5 rounded ${isActive ? 'bg-white/10' : 'bg-white/[0.05]'}`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Results Header + Controls */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">
          {results.length === 0
            ? 'No terms found. Try a different search.'
            : query
              ? `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`
              : `Showing ${results.length} terms`
          }
        </p>

        {results.length > 0 && (
          <button
            onClick={handleExpandAll}
            className="text-xs text-amber-400/70 hover:text-amber-400 border border-amber-500/20 hover:border-amber-500/40 px-3 py-1.5 rounded-lg bg-amber-500/5 hover:bg-amber-500/10 transition-all"
          >
            {expandAll ? 'Collapse All' : 'Expand All'}
          </button>
        )}
      </div>

      {/* Term Cards — Grouped by category when "All" selected, flat list otherwise */}
      {results.length === 0 ? (
        <div className="py-20 text-center">
          <Search size={32} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No terms found</p>
          <p className="text-slate-600 text-sm mt-1">Try searching for something like "Delta", "OI", or "Nifty"</p>
        </div>
      ) : activeCategory === 'All' && !query && grouped ? (
        // Grouped view
        <div className="space-y-8">
          {Object.entries(grouped).map(([category, entries]) => {
            const color = CATEGORY_COLORS[category] || 'amber'
            const cc = COLOR_CLASSES[color]
            const Icon = CATEGORY_ICONS[category] || BookOpen

            return (
              <div key={category}>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className={`w-8 h-8 rounded-lg ${cc.bg} border ${cc.border} flex items-center justify-center`}>
                    <Icon size={16} className={cc.text} />
                  </div>
                  <h2 className="text-base font-bold text-slate-200">{category}</h2>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${cc.badge}`}>
                    {entries.length} terms
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {entries.map((entry, i) => (
                    <GlossaryCard
                      key={entry.term}
                      entry={entry}
                      index={i}
                      isExpanded={expandedTerms.has(entry.term)}
                      onToggle={() => toggleTerm(entry.term)}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        // Flat search/filtered results
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {results.map((entry, i) => (
            <GlossaryCard
              key={entry.term}
              entry={entry}
              index={i}
              isExpanded={expandedTerms.has(entry.term)}
              onToggle={() => toggleTerm(entry.term)}
            />
          ))}
        </div>
      )}

      {/* Footer note */}
      <div className="pt-4 border-t border-white/[0.04] text-center">
        <p className="text-xs text-slate-600">
          📚 Definitions are educational. Market terms can have nuanced meanings depending on context.
          Not financial advice.
        </p>
      </div>
    </div>
  )
}
