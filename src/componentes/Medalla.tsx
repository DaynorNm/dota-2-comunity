import type { Jugador } from '../lib/jugadores'

export function Medalla({ jugador }: { jugador: Jugador }) {
  if (!jugador.medallas) return <span className="text-suave">Sin medalla visible</span>
  return (
    <span className="inline-flex items-center gap-2">
      {jugador.medallas.nombre}
      {jugador.puesto_ranking && <span className="cifra text-accion">#{jugador.puesto_ranking}</span>}
      {jugador.estrellas && (
        <span className="inline-flex gap-1" role="img" aria-label={`${jugador.estrellas} de 5 estrellas`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`size-2 rotate-45 ${n <= jugador.estrellas! ? 'bg-accion' : 'bg-linea'}`} />
          ))}
        </span>
      )}
    </span>
  )
}
