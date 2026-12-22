import type { Jugador } from '../lib/jugadores'

const RUTA = 'https://www.opendota.com/assets/images/dota2/rank_icons'

/** Inmortal cambia de medalla para los 100 y los 10 primeros puestos. */
export function archivoMedalla(codigo: number | null, puesto: number | null) {
  if (codigo !== 8 || !puesto || puesto > 100) return `rank_icon_${codigo ?? 0}`
  return puesto <= 10 ? 'rank_icon_8c' : 'rank_icon_8b'
}

/** Decorativa: el nombre de la medalla siempre va escrito al lado. */
export function ImagenMedalla({ jugador, lado }: { jugador: Jugador; lado: number }) {
  const { medalla_codigo, estrellas, puesto_ranking } = jugador
  const imagen = (archivo: string) => (
    <img
      key={archivo}
      src={`${RUTA}/${archivo}.png`}
      alt=""
      width={lado}
      height={lado}
      className="absolute inset-0 size-full"
      onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
    />
  )
  return (
    <span aria-hidden className="relative block shrink-0" style={{ width: lado, height: lado }}>
      {imagen(archivoMedalla(medalla_codigo, puesto_ranking))}
      {medalla_codigo !== 8 && estrellas && imagen(`rank_star_${estrellas}`)}
    </span>
  )
}
