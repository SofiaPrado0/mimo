import { useEffect, useState } from 'react'
import { sessionExpiresAt } from '@/api/client'
import { Typography } from '@/components/Typography'

export function ApiConnection() {
  const [now, setNow] = useState(0)
  const until = sessionExpiresAt()

  useEffect(() => {
    if (!until) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, until - Date.now()))
    return () => clearTimeout(timer)
  }, [until])

  return (
    <>
      <Typography variant="display">Conexão com a API</Typography>
      <Typography variant="caption">
        {until && until > now
          ? 'Conectado. As alterações são sincronizadas automaticamente.'
          : 'Conexão automática com a API local. O app mantém uma cópia neste aparelho.'}
      </Typography>
    </>
  )
}
