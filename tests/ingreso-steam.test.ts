import { describe, expect, it, vi } from 'vitest'
import { idDota, leerDatosDota, leerPerfilSteam, separarMedalla } from '../supabase/functions/_shared/dota.ts'
import { verificarIngreso } from '../supabase/functions/_shared/openid.ts'

const AHORA = Date.parse('2026-12-22T20:00:00Z')
const WEB = 'http://localhost:5173'
const ID = 'https://steamcommunity.com/openid/id/76561198000000001'

const respuesta = (cambios: Record<string, string> = {}) =>
  new URLSearchParams({
    estado: 'x',
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'id_res',
    'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
    'openid.claimed_id': ID,
    'openid.identity': ID,
    'openid.return_to': `${WEB}/entrar?estado=x`,
    'openid.response_nonce': '2026-12-22T19:59:30Zabc=',
    'openid.assoc_handle': '1234567890',
    'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    'openid.sig': 'firma=',
    ...cambios,
  })
const steam = (valido: boolean) =>
  vi.fn<typeof fetch>(async () => new Response(`ns:http://specs.openid.net/auth/2.0\nis_valid:${valido}\n`))

describe('ingreso con Steam', () => {
  it('acepta una respuesta confirmada por Steam', async () => {
    const pedir = steam(true)
    expect(await verificarIngreso(respuesta(), [WEB], pedir, AHORA)).toBe('76561198000000001')
    const enviado = pedir.mock.calls[0]![1]!.body as URLSearchParams
    expect(enviado.get('openid.mode')).toBe('check_authentication')
    expect(enviado.get('openid.sig')).toBe('firma=')
    expect(enviado.has('estado')).toBe(false)
  })

  it('rechaza una firma que Steam no reconoce', async () => {
    await expect(verificarIngreso(respuesta(), [WEB], steam(false), AHORA)).rejects.toThrow('no confirmó la firma')
  })

  it.each([
    ['otro servidor', { 'openid.op_endpoint': 'https://falso.com/openid/login' }],
    ['un ingreso hecho para otra web', { 'openid.return_to': 'https://otra.com/entrar' }],
    ['un dominio que solo se parece', { 'openid.return_to': `${WEB}.otra.com/entrar` }],
    ['un ingreso vencido', { 'openid.response_nonce': '2026-12-22T19:50:00Zabc=' }],
    ['una fecha inválida', { 'openid.response_nonce': 'nada' }],
    ['identidad fuera de la firma', { 'openid.signed': 'op_endpoint,return_to,response_nonce,assoc_handle' }],
    ['identidades distintas', { 'openid.identity': `${ID.slice(0, -1)}2` }],
    ['una identidad que no es de Steam', { 'openid.claimed_id': 'https://falso.com/openid/id/76561198000000001' }],
    ['un ingreso cancelado', { 'openid.mode': 'cancel' }],
  ])('rechaza %s sin consultar a Steam', async (_, cambios) => {
    const pedir = steam(true)
    await expect(verificarIngreso(respuesta(cambios), [WEB], pedir, AHORA)).rejects.toThrow()
    expect(pedir).not.toHaveBeenCalled()
  })

  it('rechaza campos repetidos', async () => {
    const r = respuesta()
    r.append('openid.claimed_id', ID)
    await expect(verificarIngreso(r, [WEB], steam(true), AHORA)).rejects.toThrow('se repite')
  })
})

describe('datos de Dota 2', () => {
  it('convierte el identificador y la medalla', () => {
    expect(idDota('76561198000000001')).toBe('39734273')
    expect(separarMedalla(53)).toEqual({ medalla: 5, estrellas: 3 })
    expect(separarMedalla(80)).toEqual({ medalla: 8, estrellas: null })
    expect(separarMedalla(null)).toEqual({ medalla: null, estrellas: null })
  })

  it('elige los cinco héroes con más partidas', async () => {
    const heroes = [1, 9, 3, 7, 5, 0, 8].map((games, i) => ({ hero_id: i + 1, games, win: 0 }))
    const pedir = (async (url: string) =>
      Response.json(url.endsWith('/heroes') ? heroes : { rank_tier: 74, leaderboard_rank: null })) as typeof fetch
    const datos = await leerDatosDota('76561198000000001', pedir)
    expect(datos.heroes.map((h) => h.partidas)).toEqual([9, 8, 7, 5, 3])
    expect(datos).toMatchObject({ medalla: 7, estrellas: 4, puesto: null })
  })

  it('no revela la clave de Steam cuando falla', async () => {
    const pedir = (async () => new Response('', { status: 403 })) as unknown as typeof fetch
    const error = await leerPerfilSteam('76561198000000001', 'SECRETA', pedir).catch((e: Error) => e)
    expect(String(error)).toContain('403')
    expect(String(error)).not.toContain('SECRETA')
  })
})
