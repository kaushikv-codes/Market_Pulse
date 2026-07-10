# UI/UX Design Document — MarketPulse

## 1. Design Goals
- **Wow Factor**: Create an immediate premium impression with a sleek, dark-themed, glassmorphic layout.
- **Data Density**: Present complex financial data (option chains, Greeks, charts, and schedules) cleanly without clutter.
- **Readability**: High-contrast, color-coded price action signals (emerald greens for bullishness, soft reds for bearishness, and vibrant ambers for accents and indicators).
- **Interactivity**: Fluid transitions and micro-interactions when hovering over stats or clicking tabs.

---

## 2. Visual Style & Theme Direction
- **Background**: Deep obsidian/midnight gradient (`#0A0A0F` to `#060608`).
- **Cards**: Glassmorphic panels with translucent backgrounds (`background: rgba(255, 255, 255, 0.03)`), borders (`border: 1px solid rgba(255, 255, 255, 0.08)`), and high-blur backdrops (`backdrop-filter: blur(16px)`).
- **Primary Accent**: Amber (`#F5A623`), representing financial intelligence and precision.
- **Feedback States**:
  - Bullish / Win: Emerald green (`#10B981`)
  - Bearish / Loss: Soft red (`#EF4444`)
  - Neutral / Open: Slate gray (`#64748B`)
  - Alerts / High-importance: Orange (`#F97316`)

---

## 3. Typography & Hierarchy
- **Font Family**: Inter, Roboto, or Outfit (clean geometric sans-serif fonts).
- **Size Scale**:
  - Page Titles: `1.5rem` (`text-xl`) font-bold
  - Section Headers: `0.875rem` (`text-sm`) font-bold
  - Data Labels / Descriptions: `0.6875rem` (`text-[11px]`) or `0.625rem` (`text-[10px]`) for clean high-density layout.
  - Numbers / Prices: `font-mono` to prevent shifting values.

---

## 4. Component List
- `GlassCard`: High-blur container element with thin border accents.
- `Navbar`: Sidebar layout on desktop and bottom nav bar on mobile devices.
- `TermTooltip`: Interactive glossary triggers that highlight words and show definitions on hover.
- `MarketStateBanner`: Renders dynamic market open/closed status with real-time IST clock.
- `SignalBadge`: Displays Direction (Bullish/Bearish/Neutral) along with color coding.
- `ComposedChart`: Recharts line+area visualizer mapping the intraday prediction path and range bands.

---

## 5. Page-by-Page UI Structure

### 5.1 Live Feed Page
- Dynamic top market tickers.
- Nifty 50 constituents grid with real-time percentage changes.
- Interactive Sector Heatmap showing the 11 NSE sectors colored by momentum intensity.

### 5.2 Charts Page
- Standard yfinance-backed candlestick chart rendering on TradingView Lightweight Charts.
- Horizontal TPO Volume Profile overlay mapping out the POC (Point of Control) and value area boundaries.

### 5.3 Option Chain Page
- Side-by-side calls (CE) and puts (PE) columns with strike price down the center.
- Gold/amber background shading for In-the-Money (ITM) options.
- Dynamic Greeks columns (Delta, Gamma, Theta, Vega) that recalculate based on underlying shifts.
- SVG Strategy Payoff builder underneath, showing payoff curves when legs are clicked and added.

### 5.4 Strategy & Risk Hub
- Market regime header (India VIX gauge + recommended directional bias).
- F&O Strategies tab showing strategy cards with cost, safety tips, and maximum risk.
- Stock Setups tab with entry, stop loss, target, and risk-reward ratios.
- Risk Rules tab with dynamic position sizing rules.
- Trade Log tab with log trade modal forms and logged trade tables.
- **Tomorrow's Plan** next-day prediction tab with instrument selector buttons, composed chart, invalidation notes, and session timeline plan.

---

## 6. Micro-Interactions & Animations
- **Tab Transitions**: Framer Motion `AnimatePresence` with subtle translation (`y: 8`) and opacity fades.
- **Hover States**: Hovering over trade rows, option strikes, or next-day selector buttons scale the borders (`hover:border-amber-500/40`) and change background opacity smoothly.
- **Gauge Animation**: VIX gauges load and animate to their active position from zero.
