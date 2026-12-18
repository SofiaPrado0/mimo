import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { localDate } from '@/domain/dates'

export function useToday() {
  const [today, setToday] = useState(() => localDate())
  useEffect(() => {
    function update() {
      setToday(localDate())
    }
    const timer = setInterval(update, 60000)
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update()
    })
    return () => {
      clearInterval(timer)
      subscription.remove()
    }
  }, [])
  return today
}
