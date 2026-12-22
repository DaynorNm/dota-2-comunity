import type { Heroe as Datos } from '../lib/opendota'

/** Retrato y nombre. Si la imagen falla queda el fondo y el nombre se sigue leyendo. */
export function Heroe({ heroe, soloImagen = false }: { heroe: Datos | undefined; soloImagen?: boolean }) {
  const nombre = heroe?.nombre ?? 'Héroe desconocido'
  return (
    <span className="inline-flex items-center gap-3">
      <span className="block h-8 w-14 shrink-0 overflow-hidden bg-linea" title={nombre}>
        {heroe && (
          <img
            src={heroe.imagen}
            alt={soloImagen ? nombre : ''}
            width={56}
            height={32}
            loading="lazy"
            className="h-8 w-14 object-cover"
            onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
          />
        )}
      </span>
      {!soloImagen && nombre}
    </span>
  )
}
