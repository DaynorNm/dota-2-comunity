import { Navigate, Outlet } from 'react-router'
import { useSesion } from '../lib/sesion'

export function RequiereSesion() {
  const sesion = useSesion()
  if (sesion === undefined) return <p role="status">Cargando…</p>
  if (sesion === null) return <Navigate to="/" replace />
  return <Outlet context={sesion.user.id} />
}
