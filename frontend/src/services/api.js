import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Market ────────────────────────────────────────────────────────────────
export const getMarketState = () => api.get('/api/market/market-state')
export const getGainersLosers = () => api.get('/api/market/gainers-losers')
export const getSectors = () => api.get('/api/market/sectors')
export const getQuote = (symbol) => api.get(`/api/market/quote/${encodeURIComponent(symbol)}`)

// ─── Charts ────────────────────────────────────────────────────────────────
export const getCandleData = (symbol, timeframe = '15m') =>
  api.get(`/api/charts/${encodeURIComponent(symbol)}/${timeframe}`)
export const getVolumeProfile = (symbol) =>
  api.get(`/api/charts/volume-profile/${encodeURIComponent(symbol)}`)

// ─── Signals ───────────────────────────────────────────────────────────────
export const getAllSignals = () => api.get('/api/signals/all')
export const getSignal = (symbol) => api.get(`/api/signals/${encodeURIComponent(symbol)}`)

// ─── Trades ────────────────────────────────────────────────────────────────
export const getTrades = () => api.get('/api/trades/')
export const addTrade = (trade) => api.post('/api/trades/', trade)
export const updateTrade = (id, trade) => api.put(`/api/trades/${id}`, trade)
export const deleteTrade = (id) => api.delete(`/api/trades/${id}`)

// ─── Options ───────────────────────────────────────────────────────────────
export const getOptionChain = (symbol) => api.get(`/api/options/chain/${encodeURIComponent(symbol)}`)
export const getStrategyPayoff = (params) => api.post('/api/options/payoff', params)

// ─── Strategy ──────────────────────────────────────────────────────────────
export const getLiveStrategies = () => api.get('/api/strategy/live')

// ─── Next-Day Prediction ───────────────────────────────────────────────────
export const getNextDayInstruments = () => api.get('/api/next-day/instruments')
export const getNextDayPrediction = (symbol) =>
  api.get(`/api/next-day/${encodeURIComponent(symbol)}`)

export default api
