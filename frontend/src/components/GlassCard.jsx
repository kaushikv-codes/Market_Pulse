/**
 * Reusable glassmorphism card component.
 * Usage: <GlassCard className="p-4" amber>...</GlassCard>
 */
export default function GlassCard({ children, className = '', amber = false, onClick }) {
  return (
    <div
      className={`glass-card ${amber ? 'amber-border-card' : ''} ${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
