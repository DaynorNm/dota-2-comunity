import { afterEach, describe, expect, it, vi } from 'vitest'
import { archivoMedalla } from '../src/componentes/ImagenMedalla'
import { comoDuracion, gano, haceCuanto, leerPartidas, nombreModo, porcentaje, promedioYMaximo } from '../src/lib/opendota'

const cruda = {
  match_id: 1, player_slot: 0, radiant_win: true, hero_id: 1, start_time: 0, duration: 1736, game_mode: 22,
  lobby_type: 7, kills: 4, deaths: 2, assists: 9, gold_per_min: null, xp_per_min: 700, last_hits: 200, hero_damage: 100,
}
afterEach(() => vi.unstubAllGlobals())

describe('estadísticas de OpenDota', () => {
  it.each([
    [0, true, true], [4, false, false], [128, true, false], [132, false, true],
  ])('puesto %i con victoria Radiant %s: ganó %s', (player_slot, radiant_win, esperado) => {
    expect(gano({ player_slot, radiant_win })).toBe(esperado)
  })

  it('no inventa el resultado cuando falta', () => {
    expect(gano({ player_slot: 0, radiant_win: null })).toBeNull()
  })

  it('acepta campos vacíos y calcula promedio y máximo', async () => {
    vi.stubGlobal('fetch', async () => Response.json([cruda, { ...cruda, match_id: 2, hero_id: 7, kills: 11 }]))
    const partidas = await leerPartidas('1')
    expect(partidas[0]!.gold_per_min).toBe(0)
    expect(promedioYMaximo(partidas, 'kills')).toEqual({ promedio: 7.5, maximo: 11, heroeId: 7 })
    expect(promedioYMaximo([], 'kills')).toBeNull()
  })

  it('avisa cuando se agota el límite', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 429 }))
    await expect(leerPartidas('1')).rejects.toThrow('Espera un minuto')
  })

  it.each([
    [null, null, 'rank_icon_0'], [5, null, 'rank_icon_5'], [8, null, 'rank_icon_8'], [8, 3547, 'rank_icon_8'],
    [8, 100, 'rank_icon_8b'], [8, 10, 'rank_icon_8c'],
  ])('medalla %s con puesto %s usa %s', (codigo, puesto, archivo) => {
    expect(archivoMedalla(codigo, puesto)).toBe(archivo)
  })

  it('da formato a los valores', () => {
    expect(comoDuracion(1736)).toBe('28:56')
    expect(porcentaje(1146, 2158)).toBe(53.1)
    expect(porcentaje(0, 0)).toBe(0)
    expect(nombreModo({ game_mode: 22, lobby_type: 7 })).toBe('Elección libre, clasificatoria')
    expect(nombreModo({ game_mode: 999, lobby_type: 0 })).toBe('Otro modo')
    expect(haceCuanto(0, 3 * 86_400_000)).toBe('hace 3 días')
  })
})
