import { comoDuracion, gano, type Heroe, type Partida } from '../lib/opendota'

/** Las últimas partidas como hilos: hacia arriba victoria, hacia abajo derrota. Más largo, más participación en kills. */
export function Tejido({ partidas, catalogo }: { partidas: Partida[]; catalogo: Map<number, Heroe> | undefined }) {
  const orden = [...partidas].reverse()
  const tope = Math.max(1, ...orden.map((p) => p.kills + p.assists))
  const ganadas = partidas.filter((p) => gano(p) === true).length
  const perdidas = partidas.filter((p) => gano(p) === false).length
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-lg font-semibold">Últimas {partidas.length} partidas</span>
        <span className="text-suave">{ganadas} victorias y {perdidas} derrotas. La más reciente está a la derecha.</span>
      </figcaption>
      <div
        role="img"
        aria-label={`De la más antigua a la más reciente: ${orden.map((p) => (gano(p) === null ? 'sin resultado' : gano(p) ? 'victoria' : 'derrota')).join(', ')}`}
        className="flex h-32 items-stretch gap-1 bg-panel px-3 sm:gap-2"
      >
        {orden.map((p) => {
          const resultado = gano(p)
          const largo = `${30 + (70 * (p.kills + p.assists)) / tope}%`
          return (
            <div
              key={p.match_id}
              className="grid flex-1 grid-rows-2"
              title={`${catalogo?.get(p.hero_id)?.nombre ?? 'Héroe'}: ${resultado === null ? 'sin resultado' : resultado ? 'victoria' : 'derrota'}, ${p.kills}/${p.deaths}/${p.assists}, ${comoDuracion(p.duration)}`}
            >
              <div className="flex items-end border-b border-suave/50">
                {resultado === true && <div className="w-full bg-victoria" style={{ height: largo }} />}
              </div>
              <div>{resultado === false && <div className="w-full bg-derrota" style={{ height: largo }} />}</div>
            </div>
          )
        })}
      </div>
      <p className="text-sm text-suave">Arriba victoria, abajo derrota. Cuanto más larga la barra, más kills y asistencias.</p>
    </figure>
  )
}
