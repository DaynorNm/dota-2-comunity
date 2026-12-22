type Pedir = typeof fetch

async function pedirJson(pedir: Pedir, url: string): Promise<any> {
  const r = await pedir(url, { signal: AbortSignal.timeout(10_000) })
  // Sin la URL en el mensaje: la de Steam contiene la clave.
  if (!r.ok) throw new Error(`${new URL(url).hostname} respondió ${r.status}`)
  return r.json()
}

export async function leerPerfilSteam(steamId: string, clave: string, pedir: Pedir = fetch) {
  const consulta = new URLSearchParams({ key: clave, steamids: steamId })
  const datos = await pedirJson(
    pedir,
    `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?${consulta}`,
  )
  const jugador = datos?.response?.players?.find((p: any) => p.steamid === steamId)
  if (!jugador) throw new Error('Steam no devolvió el perfil')
  return { nombre: String(jugador.personaname), avatarUrl: jugador.avatarfull ? String(jugador.avatarfull) : null }
}

/** Dota usa los 32 bits finales del SteamID64. */
export const idDota = (steamId: string) => (BigInt(steamId) - 76561197960265728n).toString()

/** OpenDota junta medalla y estrellas: 53 es Leyenda 3. */
export function separarMedalla(rankTier: unknown) {
  if (typeof rankTier !== 'number') return { medalla: null, estrellas: null }
  const medalla = Math.floor(rankTier / 10)
  const estrellas = rankTier % 10
  if (medalla < 1 || medalla > 8 || estrellas > 5) return { medalla: null, estrellas: null }
  return { medalla, estrellas: estrellas || null }
}

export async function leerDatosDota(steamId: string, pedir: Pedir = fetch) {
  const base = `https://api.opendota.com/api/players/${idDota(steamId)}`
  const [jugador, heroes] = await Promise.all([pedirJson(pedir, base), pedirJson(pedir, `${base}/heroes`)])
  return {
    ...separarMedalla(jugador?.rank_tier),
    puesto: Number.isInteger(jugador?.leaderboard_rank) ? (jugador.leaderboard_rank as number) : null,
    heroes: (Array.isArray(heroes) ? heroes : [])
      .map((h: any) => ({ id: Number(h.hero_id), partidas: Number(h.games), victorias: Number(h.win) }))
      .filter((h) => h.id > 0 && h.partidas > 0)
      .sort((a, b) => b.partidas - a.partidas)
      .slice(0, 5),
  }
}

export async function leerCatalogoHeroes(pedir: Pedir = fetch) {
  const heroes = await pedirJson(pedir, 'https://api.opendota.com/api/heroes')
  return (heroes as any[]).map((h) => ({
    id: Number(h.id),
    nombre: String(h.localized_name),
    nombre_interno: String(h.name),
  }))
}
