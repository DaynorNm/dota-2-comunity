import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { Boton } from '../componentes/Boton'
import { useSesion } from '../lib/sesion'
import { llamar, supabase } from '../lib/supabase'

type Jugador = {
  nombre: string
  avatar_url: string | null
  estrellas: number | null
  puesto_ranking: number | null
  datos_dota_actualizados_en: string | null
  medallas: { nombre: string } | null
  jugador_heroes: { partidas: number; victorias: number; heroes: { nombre: string } }[]
}

async function leerJugador(id: string) {
  const { data, error } = await supabase
    .from('jugadores')
    .select(
      'nombre, avatar_url, estrellas, puesto_ranking, datos_dota_actualizados_en, medallas(nombre), jugador_heroes(partidas, victorias, heroes(nombre))',
    )
    .eq('id', id)
    .order('partidas', { referencedTable: 'jugador_heroes', ascending: false })
    .single()
    .overrideTypes<Jugador, { merge: false }>()
  if (error) throw error
  return data
}

const fecha = new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium', timeStyle: 'short' })

export function Perfil() {
  const sesion = useSesion()
  if (sesion === undefined) return <p role="status">Cargando…</p>
  if (sesion === null) return <Navigate to="/" replace />
  return <Ficha id={sesion.user.id} />
}

function Ficha({ id }: { id: string }) {
  const consultas = useQueryClient()
  const { data: jugador, isError } = useQuery({ queryKey: ['jugador', id], queryFn: () => leerJugador(id) })
  const actualizar = useMutation({
    mutationFn: () => llamar('actualizar-perfil'),
    onSuccess: () => consultas.invalidateQueries({ queryKey: ['jugador', id] }),
  })

  // En el primer ingreso todavía no hay datos de Dota: se piden una vez.
  const { mutate, isIdle } = actualizar
  const nuevo = jugador?.datos_dota_actualizados_en === null
  useEffect(() => {
    if (nuevo && isIdle) mutate()
  }, [nuevo, isIdle, mutate])

  if (isError) return <p role="alert">No pudimos cargar tu perfil. Recarga la página.</p>
  if (!jugador) return <p role="status">Cargando…</p>

  const medalla = jugador.medallas && [jugador.medallas.nombre, jugador.estrellas].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col items-start gap-8">
      <div className="flex items-center gap-5">
        {jugador.avatar_url && <img src={jugador.avatar_url} alt="" width={96} height={96} className="rounded-md" />}
        <div className="min-w-0">
          <h1 className="text-3xl font-bold break-words">{jugador.nombre}</h1>
          <p className="text-suave">
            {medalla ?? 'Sin medalla visible'}
            {jugador.puesto_ranking && `, puesto ${jugador.puesto_ranking}`}
          </p>
        </div>
      </div>

      {jugador.jugador_heroes.length > 0 && (
        <table className="w-full max-w-lg text-left">
          <caption className="pb-3 text-left text-lg font-semibold">Héroes más jugados</caption>
          <thead className="text-sm text-suave">
            <tr>
              <th className="py-2 font-normal">Héroe</th>
              <th className="py-2 text-right font-normal">Partidas</th>
              <th className="py-2 text-right font-normal">Victorias</th>
            </tr>
          </thead>
          <tbody>
            {jugador.jugador_heroes.map((h) => (
              <tr key={h.heroes.nombre} className="border-t border-linea tabular-nums">
                <td className="py-2">{h.heroes.nombre}</td>
                <td className="py-2 text-right">{h.partidas}</td>
                <td className="py-2 text-right">{Math.round((h.victorias / h.partidas) * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!nuevo && (!medalla || jugador.jugador_heroes.length === 0) && (
        <p className="max-w-prose">
          Si falta tu medalla o tus héroes, activa «Exponer datos públicos de partidas» en las opciones de Dota 2,
          dentro de Comunidad. Después actualiza aquí; OpenDota puede tardar en recibir el cambio.
        </p>
      )}

      <div className="flex flex-col items-start gap-3">
        <Boton onClick={() => mutate()} disabled={actualizar.isPending}>
          {actualizar.isPending ? 'Actualizando…' : 'Actualizar datos de Dota 2'}
        </Boton>
        {actualizar.error && <p role="alert">{actualizar.error.message}</p>}
        {jugador.datos_dota_actualizados_en && (
          <p className="text-sm text-suave">
            Última actualización: {fecha.format(new Date(jugador.datos_dota_actualizados_en))}. Datos de OpenDota.
          </p>
        )}
      </div>
    </div>
  )
}
