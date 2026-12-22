import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router'
import { idDota } from '../../supabase/functions/_shared/dota.ts'
import { Avatar } from '../componentes/Avatar'
import { Balance, Heroes, Partidas, Resumen } from '../componentes/Estadisticas'
import { ImagenMedalla } from '../componentes/ImagenMedalla'
import { Medalla } from '../componentes/Medalla'
import { MisDatos } from '../componentes/MisDatos'
import { leerJugador, type Jugador } from '../lib/jugadores'
import { llamar } from '../lib/supabase'

export function MiPerfil() {
  const id = useOutletContext<string>()
  return <Perfil columna="id" valor={id} />
}

export function PerfilDeJugador() {
  const { steamId } = useParams()
  return <Perfil key={steamId} columna="steam_id64" valor={steamId!} />
}

function Perfil({ columna, valor }: { columna: 'id' | 'steam_id64'; valor: string }) {
  const { data, isError } = useQuery({ queryKey: ['jugador', valor], queryFn: () => leerJugador(columna, valor) })
  if (isError) return <p role="alert">No pudimos cargar este perfil. Recarga la página.</p>
  if (data === undefined) return <p role="status">Cargando…</p>
  if (data === null) return <p>Este jugador no está registrado. <Link to="/jugadores" className="underline">Ver jugadores</Link></p>
  return <Ficha jugador={data} />
}

const PESTANAS = [
  { clave: 'resumen', nombre: 'Resumen' },
  { clave: 'partidas', nombre: 'Partidas' },
  { clave: 'heroes', nombre: 'Héroes' },
]

function Ficha({ jugador }: { jugador: Jugador }) {
  const propio = useOutletContext<string>() === jugador.id
  const [consulta] = useSearchParams()
  const pestanas = propio ? [...PESTANAS, { clave: 'datos', nombre: 'Roles y Discord' }] : PESTANAS
  const actual = pestanas.find((p) => p.clave === consulta.get('ver'))?.clave ?? 'resumen'
  const cuenta = idDota(jugador.steam_id64)

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="flex min-w-0 items-center gap-5">
          <Avatar url={jugador.avatar_url} lado={112} />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="titulo text-4xl break-words sm:text-5xl">{jugador.nombre}</h1>
            <Medalla jugador={jugador} />
            <p className="text-suave">
              {jugador.jugador_roles.length > 0
                ? jugador.jugador_roles.map((r) => r.roles_juego.nombre).join(', ')
                : propio ? <Link to="?ver=datos" className="text-accion underline">Elige tus roles</Link> : 'Sin roles elegidos'}
              {jugador.discord_usuario && <span className="block">Discord: <span className="text-texto select-all">{jugador.discord_usuario}</span></span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <Balance cuenta={cuenta} />
          <ImagenMedalla jugador={jugador} lado={128} />
        </div>
      </header>

      <nav aria-label="Secciones del perfil" className="flex gap-6 overflow-x-auto border-b border-linea">
        {pestanas.map((p) => (
          <Link
            key={p.clave}
            to={p.clave === 'resumen' ? '?' : `?ver=${p.clave}`}
            replace
            preventScrollReset
            aria-current={p.clave === actual ? 'page' : undefined}
            className="-outline-offset-2 border-b-4 border-transparent py-3 whitespace-nowrap text-suave hover:text-texto aria-[current=page]:border-accion aria-[current=page]:text-texto"
          >
            {p.nombre}
          </Link>
        ))}
      </nav>

      {actual === 'resumen' && <Resumen cuenta={cuenta} propio={propio} />}
      {actual === 'partidas' && <Partidas cuenta={cuenta} propio={propio} />}
      {actual === 'heroes' && <Heroes cuenta={cuenta} propio={propio} />}
      {actual === 'datos' && <MisDatos jugador={jugador} />}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-suave">
        <p>
          Datos de <a href={`https://www.opendota.com/players/${cuenta}`} target="_blank" rel="noreferrer" className="underline">OpenDota</a>.
          El total de victorias puede no contar Turbo.
        </p>
        {propio && <ActualizarMedalla jugador={jugador} />}
      </div>
    </div>
  )
}

function ActualizarMedalla({ jugador }: { jugador: Jugador }) {
  const consultas = useQueryClient()
  const { mutate, isIdle, isPending, isSuccess, error } = useMutation({
    mutationFn: () => llamar('actualizar-perfil'),
    onSuccess: () => consultas.invalidateQueries({ queryKey: ['jugador'] }),
  })
  // En el primer ingreso todavía no hay medalla: se pide una vez.
  const nuevo = jugador.datos_dota_actualizados_en === null
  useEffect(() => {
    if (nuevo && isIdle) mutate()
  }, [nuevo, isIdle, mutate])
  return (
    <>
      <button type="button" disabled={isPending} onClick={() => mutate()} className="cursor-pointer text-accion underline disabled:opacity-60">
        {isPending ? 'Actualizando mi medalla…' : 'Actualizar mi medalla'}
      </button>
      <span role="status">{isSuccess && 'Medalla actualizada'}</span>
      {error && <span role="alert" className="text-texto">{error.message}</span>}
    </>
  )
}
