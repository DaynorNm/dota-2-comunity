export function Privacidad() {
  return (
    <article className="flex max-w-prose flex-col gap-4 [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-3xl font-bold">Privacidad</h1>
      <p>Vigente desde el 22 de diciembre de 2026.</p>
      <h2>Qué guardamos</h2>
      <ul>
        <li>De Steam: tu SteamID, nombre y foto.</li>
        <li>De OpenDota: tu medalla, tu puesto en el ranking y tus cinco héroes más jugados.</li>
        <li>De ti, si quieres darlos: tu usuario de Discord y tus roles preferidos.</li>
        <li>La fecha en que entraste por primera vez y la de tu última actualización.</li>
      </ul>
      <p>Nunca vemos ni guardamos tu contraseña de Steam.</p>
      <h2>Para qué</h2>
      <p>
        Para identificarte y armar salas y torneos equilibrados. No vendemos tus datos ni los usamos para enviarte
        publicidad.
      </p>
      <h2>Cuándo los pedimos</h2>
      <p>Tu nombre y foto, cada vez que entras. Tus datos de Dota 2, en tu primer ingreso y cuando pulsas «Actualizar».</p>
      <h2>Estadísticas públicas</h2>
      <p>
        Cuando un jugador abre un perfil, su navegador pide a OpenDota las partidas recientes, victorias y héroes de
        esa cuenta. No las guardamos. Si no quieres que se vean, desactiva «Compartir estadísticas de partidas» en las
        opciones de Dota 2. OpenDota recibe la dirección de red de quien hace la consulta, y las imágenes de héroes y
        fotos se cargan desde servidores de Steam. Las de medallas vienen de OpenDota.
      </p>
      <h2>Quién los ve</h2>
      <p>Los jugadores que entraron con su cuenta. Quien no ha entrado no los ve.</p>
      <h2>Dónde están</h2>
      <p>En servidores de Supabase en São Paulo, Brasil. Tu navegador guarda tu sesión hasta que pulsas «Salir».</p>
      <h2>Borrar tus datos</h2>
      <p>Pídelo a un administrador de la comunidad.</p>
      <h2>Sin garantías</h2>
      <p>
        Los datos de Steam y Dota 2 se muestran tal como los recibimos. Pueden tener errores o dejar de estar
        disponibles. Ni Valve ni esta comunidad garantizan su exactitud ni responden por daños derivados de su uso.
      </p>
    </article>
  )
}
