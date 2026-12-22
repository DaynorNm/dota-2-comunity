import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { guardarMisDatos, type Jugador } from '../lib/jugadores'
import { ROLES } from '../lib/roles'
import { Boton } from './Boton'

export function MisDatos({ jugador }: { jugador: Jugador }) {
  const consultas = useQueryClient()
  const [discord, setDiscord] = useState(jugador.discord_usuario ?? '')
  const [roles, setRoles] = useState(jugador.jugador_roles.map((r) => r.posicion))
  const guardar = useMutation({
    mutationFn: guardarMisDatos,
    onSuccess: () =>
      Promise.all([
        consultas.invalidateQueries({ queryKey: ['jugador'] }),
        consultas.invalidateQueries({ queryKey: ['jugadores'] }),
      ]),
  })
  const alternar = (posicion: number) => {
    guardar.reset()
    setRoles((r) => (r.includes(posicion) ? r.filter((p) => p !== posicion) : [...r, posicion]))
  }

  return (
    <form
      className="flex max-w-xl flex-col gap-8"
      onSubmit={(e) => { e.preventDefault(); guardar.mutate({ discord, roles }) }}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-semibold">Roles que juegas</legend>
        <p className="text-suave">Púlsalos en orden: primero el que mejor juegas. Los capitanes verán este orden.</p>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => {
            const orden = roles.indexOf(r.posicion)
            return (
              <button
                key={r.posicion}
                type="button"
                aria-pressed={orden >= 0}
                onClick={() => alternar(r.posicion)}
                className="flex cursor-pointer items-center gap-2 rounded-sm border border-linea px-4 py-2 hover:border-suave aria-pressed:border-accion aria-pressed:bg-panel"
              >
                {orden >= 0 && <span className="cifra text-accion">{orden + 1}.º</span>}
                {r.nombre}
              </button>
            )
          })}
        </div>
      </fieldset>
      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold">Usuario de Discord</span>
        <input
          value={discord}
          onChange={(e) => { guardar.reset(); setDiscord(e.target.value) }}
          maxLength={40}
          autoComplete="off"
          spellCheck={false}
          className="rounded-sm border border-linea bg-panel px-4 py-3"
        />
        <span className="text-sm text-suave">Opcional. Lo verán los jugadores registrados.</span>
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <Boton type="submit" disabled={guardar.isPending}>{guardar.isPending ? 'Guardando…' : 'Guardar cambios'}</Boton>
        <p role="status">{guardar.isSuccess && 'Cambios guardados'}</p>
        {guardar.error && <p role="alert" className="text-derrota">{guardar.error.message}</p>}
      </div>
    </form>
  )
}
