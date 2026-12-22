# COMUNIDAD.DT

Web de la comunidad de Dota 2 de Bolivia: fichas, salas 5vs5 y torneos.

- [Plan de construcción](docs/PLAN.md)
- [Base de datos](docs/BASE-DE-DATOS.md)

## Tecnologías

| Parte | Tecnología |
|---|---|
| Interfaz | React, Vite, TypeScript, Tailwind |
| Datos en pantalla | TanStack Query y Supabase JS (con tiempo real) |
| Base de datos, archivos y funciones | Supabase (PostgreSQL) |
| Esquema y migraciones | Drizzle ORM |
| Pruebas | Vitest y PGlite (PostgreSQL en memoria, sin Docker) |
| Hosting | Cloudflare |

## Empezar

Necesitas Node.js 22.12 o superior y Git.

```powershell
npm install
npm test
npm run dev
```

La página abre en http://localhost:5173. Las pruebas no necesitan Supabase.

## Conectar Supabase

1. Crea un proyecto en Supabase y guarda la contraseña de la base.
2. Copia la plantilla: `Copy-Item .env.example .env`
3. En **Connect** copia la URL del proyecto, la clave publicable y la conexión **Session pooler** (puerto 5432) dentro de `.env`.
4. Crea las tablas: `npm run db:migrate`

## Activar el ingreso con Steam

1. En Supabase, **Edge Functions > Secrets**, crea `STEAM_API_KEY` con tu clave de https://steamcommunity.com/dev/apikey.
2. En **Authentication > Sign In / Providers**, desactiva **Allow new users to sign up** y deja activo el proveedor Email.
   Así solo se entra con Steam: sin ese paso, cualquiera podría crear una cuenta con un correo.
3. Inicia sesión una vez con `npx supabase@3 login` y publica las funciones con `npm run funciones:publicar`.

Al publicar la web en otra dirección, crea también el secreto `ORIGENES_PERMITIDOS` con las direcciones
separadas por comas, por ejemplo `http://localhost:5173,https://comunidad.example`.

El archivo `.env` nunca se sube. Si una clave llega a GitHub, cámbiala en Supabase: borrar el commit no basta.

## Cambiar la base de datos

1. Edita `db/schema/`.
2. Genera la migración: `npm run db:generate -- --name lo_que_cambia`
3. Revisa el SQL generado y ejecuta `npm test`.
4. Aplica: `npm run db:migrate`

No edites una migración que ya se aplicó ni uses `drizzle-kit push`: se saltaría permisos y triggers.
Una tabla nueva empieza cerrada. Agrega su `grant` y su política en una migración creada con
`npm run db:generate -- --custom --name permisos_de_la_tabla`.

## Ramas

| Rama | Uso |
|---|---|
| `main` | Lo que está publicado |
| `develop` | Lo próximo a publicar |
| `feature/...` | Una función; sale de `develop` y vuelve a `develop` |
| `fix/...` | Una corrección |

```powershell
git switch develop
git pull
git switch -c feature/login-steam
```

Los commits usan `feat:`, `fix:`, `docs:`, `test:` o `chore:` y dicen qué cambia.
