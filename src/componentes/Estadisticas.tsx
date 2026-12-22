import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import {
  comoDuracion, gano, haceCuanto, leerBalance, leerCatalogo, leerHeroesJugados, leerPartidas, nombreModo, porcentaje,
  promedioYMaximo, type Heroe as DatosHeroe, type Partida,
} from '../lib/opendota'
import { Heroe } from './Heroe'
import { Tejido } from './Tejido'

const FRESCO = 10 * 60_000
const useCatalogo = () => useQuery({ queryKey: ['heroes'], queryFn: leerCatalogo, staleTime: Infinity, retry: 1 }).data
const usePartidas = (cuenta: string) =>
  useQuery({ queryKey: ['partidas', cuenta], queryFn: () => leerPartidas(cuenta), staleTime: FRESCO, retry: 1 })

const entero = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })
const celda = 'px-2 py-2 first:pl-0 last:pr-0'
const derecha = `${celda} text-right cifra`

export function Balance({ cuenta }: { cuenta: string }) {
  const { data } = useQuery({ queryKey: ['balance', cuenta], queryFn: () => leerBalance(cuenta), staleTime: FRESCO, retry: 1 })
  if (!data || data.win + data.lose === 0) return null
  return (
    <dl className="flex gap-8">
      <Dato nombre="Victorias"><span className="text-victoria">{entero.format(data.win)}</span></Dato>
      <Dato nombre="Derrotas"><span className="text-derrota">{entero.format(data.lose)}</span></Dato>
      <Dato nombre="Ganadas">{decimal.format(porcentaje(data.win, data.win + data.lose))}%</Dato>
    </dl>
  )
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-suave">{nombre}</dt>
      <dd className="cifra text-3xl">{children}</dd>
    </div>
  )
}

/** Muestra carga, error o el aviso de partidas ocultas; si no, el contenido. */
function Estado({ error, datos, propio, children }: { error: Error | null; datos: unknown[] | undefined; propio: boolean; children: ReactNode }) {
  if (error) return <p role="alert">{error.message}</p>
  if (!datos) return <p role="status">Cargando desde OpenDota…</p>
  if (datos.length === 0)
    return propio ? (
      <p className="max-w-prose">
        OpenDota no tiene partidas públicas tuyas. En Dota 2 abre las opciones, busca la sección Social y activa
        «Compartir estadísticas de partidas». Puede tardar en verse, y quizá solo aparezcan las partidas nuevas.
      </p>
    ) : (
      <p>Este jugador no comparte sus partidas de Dota 2.</p>
    )
  return children
}

const CAMPOS = [
  ['Kills', 'kills', decimal.format],
  ['Muertes', 'deaths', decimal.format],
  ['Asistencias', 'assists', decimal.format],
  ['Oro por minuto', 'gold_per_min', entero.format],
  ['Experiencia por minuto', 'xp_per_min', entero.format],
  ['Últimos golpes', 'last_hits', entero.format],
  ['Daño a héroes', 'hero_damage', entero.format],
  ['Duración', 'duration', comoDuracion],
] as const

export function Resumen({ cuenta, propio }: { cuenta: string; propio: boolean }) {
  const { data, error } = usePartidas(cuenta)
  const catalogo = useCatalogo()
  return (
    <Estado error={error} datos={data} propio={propio}>
      {data && (
        <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
          <div className="flex min-w-0 flex-col gap-12">
            <Tejido partidas={data} catalogo={catalogo} />
            <section>
              <h2 className="pb-3 text-lg font-semibold">Partidas recientes</h2>
              <TablaPartidas partidas={data.slice(0, 8)} catalogo={catalogo} />
            </section>
          </div>
          <Promedios partidas={data} catalogo={catalogo} />
        </div>
      )}
    </Estado>
  )
}

function Promedios({ partidas, catalogo }: { partidas: Partida[]; catalogo: Map<number, DatosHeroe> | undefined }) {
  return (
    <table className="w-full self-start text-left">
      <caption className="pb-3 text-left text-lg font-semibold">Promedios y mejores marcas</caption>
      <thead className="text-sm text-suave">
        <tr>
          <th className={`${celda} font-normal`}>En estas {partidas.length} partidas</th>
          <th className={`${celda} text-right font-normal`}>Promedio</th>
          <th className={`${celda} text-right font-normal`} colSpan={2}>Máximo</th>
        </tr>
      </thead>
      <tbody>
        {CAMPOS.map(([nombre, campo, formato]) => {
          const v = promedioYMaximo(partidas, campo)!
          return (
            <tr key={campo} className="border-t border-linea">
              <th className={`${celda} font-normal`}>{nombre}</th>
              <td className={`${derecha} text-lg`}>{formato(v.promedio)}</td>
              <td className={derecha}>{formato(v.maximo)}</td>
              <td className={`${celda} w-14`}><Heroe heroe={catalogo?.get(v.heroeId)} soloImagen /></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function Partidas({ cuenta, propio }: { cuenta: string; propio: boolean }) {
  const { data, error } = usePartidas(cuenta)
  const catalogo = useCatalogo()
  return (
    <Estado error={error} datos={data} propio={propio}>
      {data && <TablaPartidas partidas={data} catalogo={catalogo} completa />}
    </Estado>
  )
}

function TablaPartidas({ partidas, catalogo, completa = false }: { partidas: Partida[]; catalogo: Map<number, DatosHeroe> | undefined; completa?: boolean }) {
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-suave">
        <tr>
          <th className={`${celda} font-normal`}>Héroe</th>
          <th className={`${celda} font-normal`}>Resultado</th>
          {completa && <th className={`${celda} hidden font-normal lg:table-cell`}>Modo</th>}
          <th className={`${celda} text-right font-normal`}><abbr title="Kills, muertes y asistencias" className="no-underline">K/M/A</abbr></th>
          {completa && <th className={`${celda} hidden text-right font-normal sm:table-cell`}>Oro/min</th>}
          <th className={`${celda} hidden text-right font-normal sm:table-cell`}>Duración</th>
        </tr>
      </thead>
      <tbody>
        {partidas.map((p) => {
          const resultado = gano(p)
          return (
            <tr key={p.match_id} className="border-t border-linea">
              <td className={celda}>
                <span className="sm:hidden"><Heroe heroe={catalogo?.get(p.hero_id)} soloImagen /></span>
                <span className="hidden sm:inline"><Heroe heroe={catalogo?.get(p.hero_id)} /></span>
              </td>
              <td className={celda}>
                <a href={`https://www.opendota.com/matches/${p.match_id}`} target="_blank" rel="noreferrer" className={`underline decoration-transparent hover:decoration-current ${resultado === null ? '' : resultado ? 'text-victoria' : 'text-derrota'}`}>
                  {resultado === null ? 'Sin resultado' : resultado ? 'Victoria' : 'Derrota'}
                </a>
                <span className="block text-sm text-suave">{haceCuanto(p.start_time + p.duration)}</span>
              </td>
              {completa && <td className={`${celda} hidden lg:table-cell`}>{nombreModo(p)}</td>}
              <td className={derecha}>{p.kills}/{p.deaths}/{p.assists}</td>
              {completa && <td className={`${derecha} hidden sm:table-cell`}>{entero.format(p.gold_per_min)}</td>}
              <td className={`${derecha} hidden sm:table-cell`}>{comoDuracion(p.duration)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function Heroes({ cuenta, propio }: { cuenta: string; propio: boolean }) {
  const { data, error } = useQuery({ queryKey: ['heroes-jugados', cuenta], queryFn: () => leerHeroesJugados(cuenta), staleTime: FRESCO, retry: 1 })
  const catalogo = useCatalogo()
  return (
    <Estado error={error} datos={data} propio={propio}>
      {data && (
        <table className="w-full max-w-3xl text-left">
          <thead className="text-sm text-suave">
            <tr>
              <th className={`${celda} font-normal`}>Héroe</th>
              <th className={`${celda} hidden font-normal sm:table-cell`}>Última vez</th>
              <th className={`${celda} text-right font-normal`}>Partidas</th>
              <th className={`${celda} text-right font-normal`}>Ganadas</th>
              <th className={`${celda} hidden w-40 sm:table-cell`}><span className="sr-only">Proporción</span></th>
            </tr>
          </thead>
          <tbody>
            {data.map((h) => {
              const ganadas = porcentaje(h.win, h.games)
              return (
                <tr key={h.hero_id} className="border-t border-linea">
                  <td className={celda}><Heroe heroe={catalogo?.get(h.hero_id)} /></td>
                  <td className={`${celda} hidden text-suave sm:table-cell`}>{h.last_played ? haceCuanto(h.last_played) : ''}</td>
                  <td className={derecha}>{h.games}</td>
                  <td className={derecha}>{decimal.format(ganadas)}%</td>
                  <td className={`${celda} hidden sm:table-cell`} aria-hidden>
                    <span className="flex h-2 bg-derrota"><span className="border-r-2 border-fondo bg-victoria" style={{ width: `${ganadas}%` }} /></span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Estado>
  )
}
