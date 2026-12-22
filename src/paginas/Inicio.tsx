import { Link } from 'react-router'
import { Boton } from '../componentes/Boton'
import { useSesion } from '../lib/sesion'
import { irASteam } from '../lib/steam'

export function Inicio() {
  const sesion = useSesion()
  return (
    <div className="flex flex-col items-start gap-6">
      <h1 className="titulo text-5xl sm:text-7xl">Dota 2 en Bolivia</h1>
      <p className="max-w-prose text-lg text-suave">
        Salas 5vs5 y torneos de la comunidad.{sesion === null && ' Entra con Steam para crear tu perfil de jugador.'}
      </p>
      {sesion === null && (
        <>
          <Boton onClick={irASteam}>Entrar con Steam</Boton>
          <p className="max-w-prose text-sm text-suave">
            Escribes tu contraseña en la página de Steam, nunca aquí. Guardamos tu SteamID, nombre, foto, medalla y
            tus cinco héroes más jugados, y los demás jugadores registrados pueden verlos.{' '}
            <Link to="/privacidad" className="underline">Más detalles</Link>
          </p>
        </>
      )}
      {sesion && (
        <p className="flex flex-wrap gap-6 text-lg">
          <Link to="/perfil" className="underline">Ver mi perfil</Link>
          <Link to="/jugadores" className="underline">Ver jugadores</Link>
        </p>
      )}
    </div>
  )
}
