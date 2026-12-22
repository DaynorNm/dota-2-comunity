import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../componentes/Avatar'
import { ImagenMedalla } from '../componentes/ImagenMedalla'
import { Medalla } from '../componentes/Medalla'
import { leerJugadores } from '../lib/jugadores'
import { ROLES } from '../lib/roles'

const campo = 'rounded-sm border border-linea bg-panel px-4 py-2'

export function Jugadores() {
  const { data, isError } = useQuery({ queryKey: ['jugadores'], queryFn: leerJugadores })
  const [texto, setTexto] = useState('')
  const [rol, setRol] = useState(0)

  const buscado = texto.trim().toLocaleLowerCase('es')
  const visibles = data?.filter(
    (j) =>
      (!buscado || `${j.nombre} ${j.discord_usuario ?? ''}`.toLocaleLowerCase('es').includes(buscado)) &&
      (!rol || j.jugador_roles.some((r) => r.posicion === rol)),
  )

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="titulo text-4xl sm:text-5xl">Jugadores</h1>
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1 text-sm text-suave">
            Buscar por nombre o Discord
            <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} className={`${campo} text-base text-texto`} />
          </label>
          <label className="flex flex-col gap-1 text-sm text-suave">
            Rol
            <select value={rol} onChange={(e) => setRol(Number(e.target.value))} className={`${campo} text-base text-texto`}>
              <option value={0}>Todos</option>
              {ROLES.map((r) => <option key={r.posicion} value={r.posicion}>{r.nombre}</option>)}
            </select>
          </label>
        </div>
      </div>

      {isError && <p role="alert">No pudimos cargar los jugadores. Recarga la página.</p>}
      {!data && !isError && <p role="status">Cargando…</p>}
      {visibles?.length === 0 && <p>Ningún jugador coincide con tu búsqueda.</p>}
      <ul className="border-b border-linea empty:hidden">
        {visibles?.map((j) => (
          <li key={j.id}>
            <Link
              to={`/jugadores/${j.steam_id64}`}
              className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-t border-linea py-3 hover:bg-panel sm:grid-cols-[auto_2fr_1.5fr_2fr]"
            >
              <span className="row-span-3 sm:row-span-1"><Avatar url={j.avatar_url} lado={56} /></span>
              <span className="min-w-0 truncate text-lg font-semibold">{j.nombre}</span>
              <span className="flex items-center gap-3">
                <ImagenMedalla jugador={j} lado={48} />
                <Medalla jugador={j} />
              </span>
              <span className="text-suave">{j.jugador_roles.map((r) => r.roles_juego.nombre).join(', ') || 'Sin roles elegidos'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
