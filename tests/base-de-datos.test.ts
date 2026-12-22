import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { como, crearBase, crearJugador } from './base'

let pg: PGlite
let ana: string
let beto: string
let cajera: string

const ajustar = (jugador: string, tipo: string, cantidad: number) =>
  pg.query(`select privado.mover_fichas($1, $2, $3, 'ajuste', null, 'prueba', $4)`, [jugador, tipo, cantidad, cajera])

const saldo = async (jugador: string, tipo: string) =>
  (await pg.query<{ cantidad: number }>('select cantidad from saldos where jugador_id = $1 and tipo_ficha = $2', [
    jugador, tipo,
  ])).rows[0]?.cantidad ?? 0

const crearRetiro = async (jugador: string) =>
  (await pg.query<{ id: string }>(
    `insert into retiros (jugador_id, fichas, valor_ficha_centavos, qr_cobro_ruta) values ($1, 1, 900, 'qr.png') returning id`,
    [jugador],
  )).rows[0]!.id

beforeAll(async () => {
  pg = await crearBase()
  ana = await crearJugador(pg)
  beto = await crearJugador(pg)
  cajera = await crearJugador(pg, ['cajero'])
  await ajustar(ana, 'normal', 5)
  await ajustar(ana, 'no_retirable', 2)
  await ajustar(beto, 'normal', 3)
})

describe('libro de fichas', () => {
  it('suma el saldo por tipo de ficha', async () => {
    expect(await saldo(ana, 'normal')).toBe(5)
    expect(await saldo(ana, 'no_retirable')).toBe(2)
  })

  it('no deja gastar más de lo que hay', async () => {
    await expect(ajustar(ana, 'normal', -6)).rejects.toThrow('Saldo insuficiente')
  })

  it('no deja modificar, borrar ni vaciar movimientos', async () => {
    await expect(pg.query('update movimientos_ficha set cantidad = 99')).rejects.toThrow('no permite modificar')
    await expect(pg.query('delete from movimientos_ficha')).rejects.toThrow('no permite modificar')
    await expect(pg.query('truncate movimientos_ficha')).rejects.toThrow('no permite modificar')
  })

  it('no deja retirar fichas no retirables ni descontar dos veces un retiro', async () => {
    const id = await crearRetiro(ana)
    const mover = (tipo: string) =>
      pg.query(`select privado.mover_fichas($1, $2, -1, 'retiro', $3)`, [ana, tipo, id])
    await expect(mover('no_retirable')).rejects.toThrow('no se pueden retirar')
    await mover('normal')
    await expect(mover('normal')).rejects.toThrow('movimientos_retiro_unico')
  })

  it('exige que cada movimiento indique su origen', async () => {
    await expect(pg.query(`select privado.mover_fichas($1, 'normal', 2, 'premio_sala')`, [ana])).rejects.toThrow(
      'movimientos_origen_valido',
    )
  })
})

describe('recargas y retiros', () => {
  it('rechaza un número de operación repetido, salvo que el anterior se haya rechazado', async () => {
    const enviar = () =>
      pg.query(
        `insert into recargas (jugador_id, paquete_id, monto_centavos, numero_operacion, comprobante_ruta)
         select $1, id, precio_centavos, 'OP-1', 'c.jpg' from paquetes_recarga where nombre = '1 ficha'`,
        [ana],
      )
    await enviar()
    await expect(enviar()).rejects.toThrow('recargas_operacion_unica')
    await pg.query(
      `update recargas set estado = 'rechazada', motivo_rechazo = 'foto borrosa', revisado_por = $1, revisado_en = now()`,
      [cajera],
    )
    await enviar()
  })

  it('nadie aprueba su propio dinero', async () => {
    await expect(
      pg.query(`update recargas set estado = 'aprobada', revisado_por = jugador_id, revisado_en = now() where estado = 'pendiente'`),
    ).rejects.toThrow('recargas_no_autoaprobada')
    const id = await crearRetiro(cajera)
    await expect(
      pg.query('insert into retiro_aprobaciones (retiro_id, aprobador_id) values ($1, $2)', [id, cajera]),
    ).rejects.toThrow('su propio retiro')
  })
})

describe('permisos desde el navegador', () => {
  it('cada jugador ve solo sus fichas; la cajera ve todas', async () => {
    const dueños = async (quien: string) =>
      new Set((await como<{ jugador_id: string }>(pg, quien, 'select jugador_id from saldos')).map((f) => f.jugador_id))
    expect(await dueños(beto)).toEqual(new Set([beto]))
    expect(await dueños(cajera)).toEqual(new Set([ana, beto]))
  })

  it.each([
    ['crear fichas', `insert into movimientos_ficha (jugador_id, tipo_ficha, cantidad, concepto) values (auth.uid(), 'normal', 9, 'ajuste')`],
    ['llamar a mover_fichas', `select privado.mover_fichas(auth.uid(), 'normal', 9, 'ajuste', null, 'x', auth.uid())`],
    ['darse permisos', `insert into jugador_permisos (jugador_id, permiso) values (auth.uid(), 'dueno')`],
    ['cambiar su medalla', 'update jugadores set medalla_codigo = 8'],
    ['cambiar las reglas', 'update configuracion set valor_retiro_centavos = 5000'],
    ['aprobar una recarga', `update recargas set estado = 'aprobada'`],
  ])('un jugador no puede %s', async (_, consulta) => {
    await expect(como(pg, beto, consulta)).rejects.toThrow('permission denied')
  })

  it('un jugador edita su Discord y sus roles, no los de otros', async () => {
    await como(pg, beto, `update jugadores set discord_usuario = 'beto'`)
    const filas = (await pg.query<{ id: string }>(`select id from jugadores where discord_usuario = 'beto'`)).rows
    expect(filas).toEqual([{ id: beto }])
    await como(pg, beto, 'insert into jugador_roles values (auth.uid(), 2, 1)')
    await expect(como(pg, beto, 'insert into jugador_roles values ($1, 2, 1)', [ana])).rejects.toThrow('row-level security')
  })

  it('todas las tablas tienen RLS y al menos una política', async () => {
    const { rows } = await pg.query(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and (not c.relrowsecurity or not exists (select 1 from pg_policy p where p.polrelid = c.oid))`)
    expect(rows).toEqual([])
  })

  it('un visitante sin sesión no lee ninguna tabla', async () => {
    const { rows } = await pg.query(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r', 'v') and has_table_privilege('anon', c.oid, 'select')`)
    expect(rows).toEqual([])
  })
})

describe('datos de Dota 2', () => {
  const guardar = (heroes: object[]) =>
    pg.query(`select guardar_datos_dota($1, 5::smallint, 3::smallint, null, $2)`, [ana, JSON.stringify(heroes)])

  it('reemplaza la medalla y los héroes como el servidor', async () => {
    await pg.exec(`insert into heroes values (1, 'Anti-Mage', 'npc_dota_hero_antimage'), (2, 'Axe', 'npc_dota_hero_axe')`)
    await pg.exec('set role service_role')
    try {
      await guardar([{ id: 1, partidas: 10, victorias: 6 }])
      await guardar([{ id: 2, partidas: 20, victorias: 9 }])
    } finally {
      await pg.exec('reset role')
    }
    const { rows } = await pg.query('select heroe_id, partidas, victorias from jugador_heroes')
    expect(rows).toEqual([{ heroe_id: 2, partidas: 20, victorias: 9 }])
  })

  it('un jugador no puede usarla para subirse la medalla', async () => {
    await expect(
      como(pg, beto, `select guardar_datos_dota(auth.uid(), 8::smallint, null, 1, '[]')`),
    ).rejects.toThrow('permission denied')
  })
})

describe('mis datos', () => {
  const guardar = (discord: string, roles: number[]) =>
    como(pg, beto, 'select guardar_mis_datos($1, $2::smallint[])', [discord, roles])
  const leer = async () =>
    (
      await pg.query(
        `select discord_usuario, array(select posicion from jugador_roles where jugador_id = j.id order by prioridad) as roles
         from jugadores j where id = $1`,
        [beto],
      )
    ).rows[0]

  it('reemplaza Discord y roles en el orden elegido', async () => {
    await guardar(' beto.bo ', [3, 1])
    expect(await leer()).toEqual({ discord_usuario: 'beto.bo', roles: [3, 1] })
    await guardar('', [5])
    expect(await leer()).toEqual({ discord_usuario: null, roles: [5] })
  })

  it('si algo es inválido no cambia nada', async () => {
    await expect(guardar('nuevo', [2, 2])).rejects.toThrow('jugador_roles')
    await expect(guardar('nuevo', [9])).rejects.toThrow('jugador_roles')
    await expect(guardar('x'.repeat(41), [1])).rejects.toThrow('jugadores_discord_valido')
    expect(await leer()).toEqual({ discord_usuario: null, roles: [5] })
  })
})

describe('salas y torneos', () => {
  it('una sala no puede pagar más fichas de las que entran', async () => {
    const crear = (premio: number) =>
      pg.query(
        `insert into salas (nombre, modo, metodo_capitanes, fichas_entrada, fichas_por_ganador, creado_por)
         values ('Sala', 'modo_capitan', 'votacion', 1, $1, $2)`,
        [premio, cajera],
      )
    await crear(2)
    await expect(crear(3)).rejects.toThrow('salas_premio_cubierto')
  })

  it('calcula posiciones y no mezcla equipos de otros torneos', async () => {
    const uno = async (consulta: string, valores: unknown[]) =>
      (await pg.query<{ id: string }>(consulta + ' returning id', valores)).rows[0]!.id
    const torneo = () =>
      uno(`insert into torneos (nombre, modo, fichas_entrada, creado_por) values ('T', 'modo_capitan', 2, $1)`, [cajera])
    const equipo = (t: string, nombre: string) =>
      uno('insert into equipos (torneo_id, nombre) values ($1, $2)', [t, nombre])

    const [t1, t2] = [await torneo(), await torneo()]
    const [a, b, ajeno] = [await equipo(t1, 'A'), await equipo(t1, 'B'), await equipo(t2, 'C')]
    const fase = await uno(`insert into fases (torneo_id, numero, tipo) values ($1, 1, 'grupos')`, [t1])
    const cruce = (rival: string, posicion: number) =>
      uno(
        `insert into cruces (torneo_id, fase_id, ronda, posicion, equipo_a_id, equipo_b_id) values ($1, $2, 1, $3, $4, $5)`,
        [t1, fase, posicion, a, rival],
      )
    await expect(cruce(ajeno, 1)).rejects.toThrow('cruces_equipo_b_fk')

    const c = await cruce(b, 1)
    const jugar = (radiant: string) =>
      pg.query(
        `insert into partidas (cruce_id, equipo_radiant_id, ganador, kills_radiant, kills_dire, duracion_segundos, finalizada_en, registrada_por)
         values ($1, $2, 'dire', 20, 35, 1800, now(), $3)`,
        [c, radiant, cajera],
      )
    await expect(jugar(ajeno)).rejects.toThrow('no pertenece')
    await jugar(a)
    const { rows } = await pg.query(
      'select equipo_id, victorias, derrotas, diferencia_kills from tabla_posiciones order by victorias desc',
    )
    expect(rows).toEqual([
      { equipo_id: b, victorias: 1, derrotas: 0, diferencia_kills: 15 },
      { equipo_id: a, victorias: 0, derrotas: 1, diferencia_kills: -15 },
    ])
  })
})
