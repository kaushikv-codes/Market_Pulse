import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HelpCircle } from 'lucide-react'
import { GLOSSARY } from '../data/glossary'

/**
 * TermTooltip — wraps a financial term with an inline hover tooltip.
 *
 * Usage:
 *   <TermTooltip term="Delta (Δ)">Delta</TermTooltip>
 *   <TermTooltip term="PCR">PCR</TermTooltip>
 *
 * Props:
 *   term        - The term key to look up in the glossary (must match glossary entry)
 *   children    - The visible text/element to wrap
 *   showIcon    - Whether to show the "?" icon (default: true)
 *   className   - Extra classes on the wrapper span
 */
export default function TermTooltip({ term, children, showIcon = true, className = '' }) {
  const [visible, setVisible] = useState(false)
  const [position, setPosition] = useState('top')
  const wrapperRef = useRef(null)
  const tooltipRef = useRef(null)

  const termLower = term?.toLowerCase() || ''
  const entry = GLOSSARY.find(
    g =>
      g.term.toLowerCase() === termLower ||
      g.tags.some(tag => tag === termLower) ||
      g.term.toLowerCase().includes(termLower) ||
      termLower.includes(g.term.toLowerCase().split('(')[0].trim())
  )

  if (!entry) {
    // No glossary match, render children as-is
    return <span className={className}>{children}</span>
  }

  // Determine tooltip position based on viewport
  const handleMouseEnter = () => {
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect()
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom
      setPosition(spaceAbove < 140 || spaceBelow > spaceAbove ? 'bottom' : 'top')
    }
    setVisible(true)
  }

  return (
    <span
      ref={wrapperRef}
      className={`relative inline-flex items-center gap-0.5 cursor-help group ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setVisible(false)}
      onFocus={handleMouseEnter}
      onBlur={() => setVisible(false)}
      tabIndex={0}
    >
      {/* Underlined term text */}
      <span className="border-b border-dashed border-amber-500/40 hover:border-amber-400/80 transition-colors text-inherit">
        {children}
      </span>

      {/* Optional ? Icon */}
      {showIcon && (
        <HelpCircle
          size={11}
          className="text-amber-500/50 group-hover:text-amber-400 transition-colors flex-shrink-0"
        />
      )}

      {/* Tooltip Popup */}
      <AnimatePresence>
        {visible && (
          <motion.div
            ref={tooltipRef}
            initial={{ opacity: 0, y: position === 'top' ? 6 : -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: position === 'top' ? 4 : -4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute z-[200] w-72 pointer-events-none
              ${position === 'top'
                ? 'bottom-full mb-2 left-1/2 -translate-x-1/2'
                : 'top-full mt-2 left-1/2 -translate-x-1/2'
              }
            `}
            style={{ filter: 'drop-shadow(0 4px 24px rgba(0,0,0,0.6))' }}
          >
            {/* Arrow */}
            <div
              className={`absolute left-1/2 -translate-x-1/2 w-0 h-0 
                ${position === 'top'
                  ? 'top-full border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-[#1a1a2e]'
                  : 'bottom-full border-l-[6px] border-r-[6px] border-b-[6px] border-transparent border-b-[#1a1a2e]'
                }
              `}
            />
            
            {/* Card */}
            <div className="bg-[#1a1a2e] border border-amber-500/20 rounded-xl p-3.5 shadow-2xl">
              {/* Term header */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/25 text-amber-400 rounded uppercase tracking-wider">
                  {entry.category}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-100 mb-1.5 leading-tight">
                {entry.term}
              </div>
              
              {/* Short definition */}
              <div className="text-xs text-amber-300/80 font-medium mb-2 leading-relaxed">
                {entry.shortDef}
              </div>

              {/* Divider */}
              <div className="border-t border-white/[0.05] my-2" />
              
              {/* Plain English */}
              <div className="text-[11px] text-slate-400 leading-relaxed">
                {entry.plainEnglish}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
}
