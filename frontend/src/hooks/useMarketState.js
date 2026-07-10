import { useState, useEffect } from 'react'

/**
 * Determines current market state based on IST time.
 * Returns: 'live' | 'pre-market' | 'closed'
 */
export function useMarketState() {
  const [state, setState] = useState({ status: 'closed', label: 'Market Closed', istTime: '' })

  useEffect(() => {
    const compute = () => {
      const now = new Date()
      const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
      const hours = ist.getHours()
      const mins = ist.getMinutes()
      const totalMins = hours * 60 + mins
      const weekday = ist.getDay() // 0=Sun, 6=Sat

      const timeStr = ist.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kolkata',
      }) + ' IST'

      const dateStr = ist.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })

      let status, label

      if (weekday === 0 || weekday === 6) {
        status = 'closed'
        label = 'Market Closed'
      } else if (totalMins < 525) {  // before 8:45
        status = 'closed'
        label = 'Market Closed'
      } else if (totalMins < 555) {  // 8:45 – 9:15
        status = 'pre-market'
        label = 'Pre-Market'
      } else if (totalMins < 930) {  // 9:15 – 15:30
        status = 'live'
        label = 'Market Live'
      } else {
        status = 'closed'
        label = 'Market Closed'
      }

      setState({ status, label, istTime: timeStr, istDate: dateStr })
    }

    compute()
    const id = setInterval(compute, 1000)
    return () => clearInterval(id)
  }, [])

  return state
}
