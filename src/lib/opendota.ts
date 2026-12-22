import { z } from 'zod'

// Se consulta desde el navegador: cada persona usa su propio límite gratuito y no guardamos estas partidas.
const API = 'https://api.opendota.com/api'

export class LimiteOpenDota extends Error {}

async function pedir<T>(ruta: string, forma: z.ZodType<T>): Promise<T> {
  const r = await fetch(`${API}${ruta}`, { signal: AbortSignal.timeout(15_000) })
  if (r.status === 429) throw new LimiteOpenDota('Demasiadas consultas a OpenDota. Espera un minuto y recarga.')
  if (!r.ok) throw new Error('OpenDota no responde. Intenta más tarde.')
  return forma.parse(await r.json())
}

const numero = z.number().nullish().transform((n) => n ?? 0)

const formaPartida = z.object({
  match_id: z.number(),
  player_slot: z.number(),
  radiant_win: z.boolean().nullish(),
  hero_id: z.number(),
  start_time: z.number(),
  duration: numero,
  game_mode: numero,
  lobby_type: numero,
  kills: numero,
  deaths: numero,
  assists: numero,
  gold_per_min: numero,
  xp_per_min: numero,
  last_hits: numero,
  hero_damage: numero,
})
export type Partida = z.infer<typeof formaPartida>
export type Heroe = { nombre: string; imagen: string }

export const leerPartidas = (cuenta: string) => pedir(`/players/${cuenta}/recentMatches`, z.array(formaPartida))

export const leerBalance = (cuenta: string) => pedir(`/players/${cuenta}/wl`, z.object({ win: numero, lose: numero }))

export const leerHeroesJugados = async (cuenta: string) =>
  (
    await pedir(
      `/players/${cuenta}/heroes`,
      z.array(z.object({ hero_id: z.coerce.number(), games: numero, win: numero, last_played: numero })),
    )
  )
    .filter((h) => h.games > 0)
    .sort((a, b) => b.games - a.games)

export const leerCatalogo = async () =>
  new Map<number, Heroe>(
    (await pedir('/heroes', z.array(z.object({ id: z.number(), name: z.string(), localized_name: z.string() })))).map(
      (h) => [
        h.id,
        {
          nombre: h.localized_name,
          imagen: `https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${h.name.replace('npc_dota_hero_', '')}.png`,
        },
      ],
    ),
  )

/** `null` si la partida no tiene resultado. Los puestos 0 a 127 son Radiant. */
export const gano = (p: Pick<Partida, 'player_slot' | 'radiant_win'>) =>
  p.radiant_win == null ? null : p.radiant_win === p.player_slot < 128

const MODOS: Record<number, string> = {
  1: 'Elección libre',
  2: 'Modo Capitán',
  3: 'Selección al azar',
  4: 'Selección simple',
  5: 'Todo al azar',
  16: 'Draft de capitanes',
  18: 'Draft de habilidades',
  22: 'Elección libre',
  23: 'Turbo',
}
export const nombreModo = (p: Pick<Partida, 'game_mode' | 'lobby_type'>) =>
  (MODOS[p.game_mode] ?? 'Otro modo') + (p.lobby_type === 7 ? ', clasificatoria' : '')

export const porcentaje = (parte: number, total: number) => (total ? Math.round((parte / total) * 1000) / 10 : 0)

export function promedioYMaximo(partidas: Partida[], campo: 'kills' | 'deaths' | 'assists' | 'gold_per_min' | 'xp_per_min' | 'last_hits' | 'hero_damage' | 'duration') {
  if (!partidas.length) return null
  const mejor = partidas.reduce((a, b) => (b[campo] > a[campo] ? b : a))
  return {
    promedio: partidas.reduce((suma, p) => suma + p[campo], 0) / partidas.length,
    maximo: mejor[campo],
    heroeId: mejor.hero_id,
  }
}

export const comoDuracion = (segundos: number) =>
  `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, '0')}`

export function haceCuanto(unix: number, ahora = Date.now()) {
  const minutos = Math.round((unix * 1000 - ahora) / 60_000)
  const f = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
  if (minutos > -60) return f.format(minutos, 'minute')
  if (minutos > -1440) return f.format(Math.round(minutos / 60), 'hour')
  if (minutos > -43_200) return f.format(Math.round(minutos / 1440), 'day')
  if (minutos > -525_600) return f.format(Math.round(minutos / 43_200), 'month')
  return f.format(Math.round(minutos / 525_600), 'year')
}
