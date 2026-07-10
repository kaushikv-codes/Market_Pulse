import { Routes, Route } from 'react-router-dom'
import { Sidebar, BottomNav } from './components/Navbar'
import LiveFeed from './pages/LiveFeed'
import Charts from './pages/Charts'
import Predictions from './pages/Predictions'
import StrategyHub from './pages/StrategyHub'
import SectorIntelligence from './pages/SectorIntelligence'
import OptionTrading from './pages/OptionTrading'
import Learn from './pages/Learn'

export default function App() {
  return (
    <div className="min-h-screen bg-[#0A0A0F]">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Main content */}
      <main className="lg:ml-60 min-h-screen pb-20 lg:pb-0">
        <Routes>
          <Route path="/" element={<LiveFeed />} />
          <Route path="/charts" element={<Charts />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/options" element={<OptionTrading />} />
          <Route path="/strategy" element={<StrategyHub />} />
          <Route path="/sectors" element={<SectorIntelligence />} />
          <Route path="/learn" element={<Learn />} />
        </Routes>
      </main>

      {/* Mobile bottom nav */}
      <BottomNav />
    </div>
  )
}
