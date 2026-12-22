import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Boton } from '../componentes/Boton'
import { completarIngreso, irASteam } from '../lib/steam'

export function Entrar() {
  const { search } = useLocation()
  const navegar = useNavigate()
  const [error, setError] = useState<string>()

  useEffect(() => {
    let vigente = true
    completarIngreso(search).then(
      () => vigente && navegar('/perfil', { replace: true }),
      (e: Error) => vigente && setError(e.message),
    )
    return () => { vigente = false }
  }, [search, navegar])

  if (!error) return <p role="status">Confirmando tu cuenta con Steam…</p>
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-2xl font-bold">No pudiste entrar</h1>
      <p role="alert">{error}</p>
      <Boton onClick={irASteam}>Entrar con Steam</Boton>
    </div>
  )
}
