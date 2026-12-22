// Aplica las migraciones y comprueba el resultado. Nunca imprime la contraseña.
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

let destino
try {
  destino = new URL(process.env.DATABASE_URL ?? '')
} catch {
  console.error('ERROR: DATABASE_URL falta o está mal escrita en el archivo .env')
  process.exit(1)
}

const esLocal = ['localhost', '127.0.0.1'].includes(destino.hostname)
const sql = postgres(destino.href, {
  max: 1,
  ssl: esLocal ? false : 'require',
  connect_timeout: 20,
  onnotice: () => {},
})

try {
  console.log(`Conectando a ${destino.hostname}...`)
  await sql`select 1`
  console.log('Conexión correcta. Aplicando migraciones...')
  await migrate(drizzle(sql), { migrationsFolder: 'db/migrations' })
  const [tablas] = await sql`
    select count(*)::int as total from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'`
  const [medallas] = await sql`select count(*)::int as total from public.medallas`
  console.log(`LISTO: ${tablas.total} tablas en la base y ${medallas.total} medallas cargadas.`)
} catch (error) {
  const causa = error.cause ?? error
  console.error(`ERROR: ${causa.message || causa.code || 'sin detalle'}${causa.code ? ` (${causa.code})` : ''}`)
  process.exitCode = 1
} finally {
  await sql.end({ timeout: 5 })
}
