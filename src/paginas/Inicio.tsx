export function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold sm:text-6xl">COMUNIDAD.DT</h1>
      <p className="max-w-prose text-lg text-suave">
        Salas <span className="text-radiant">5</span>vs<span className="text-dire">5</span> y torneos de la
        comunidad de Dota 2 de Bolivia. Muy pronto podrás entrar con tu cuenta de Steam.
      </p>
      <footer className="border-t border-linea pt-6 text-sm text-suave">
        Proyecto de la comunidad, sin relación con Valve. Dota 2 es una marca de Valve Corporation.
      </footer>
    </main>
  )
}
