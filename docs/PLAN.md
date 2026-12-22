# Plan de construcción

## Cómo se conecta todo

```mermaid
flowchart LR
  J[Navegador del jugador] -->|archivos de la web| C[Cloudflare]
  J -->|lee con RLS y tiempo real| B[(PostgreSQL en Supabase)]
  J -->|acciones| F[Funciones de la base]
  F --> B
  J -->|login| E[Edge Function de Steam]
  E --> S[Steam]
  E --> B
  E -->|medalla y héroes| O[OpenDota]
```

El navegador lee, pero no escribe saldos, resultados ni permisos. Esas acciones pasan por
funciones que validan quién pide y qué puede hacer.

## Fase 0. Base (hecha)

- [x] Proyecto, ramas y verificación automática en GitHub
- [x] Esquema, permisos, auditoría y datos iniciales
- [x] Pruebas de la base

## Fase 1. Reemplazar el Excel

- [x] `feature/login-steam`: entrar con Steam, medalla y héroes, y página de privacidad
- [x] `feature/perfiles`: roles, Discord, lista de jugadores y estadísticas públicas de OpenDota
- [ ] `feature/recargas`: elegir paquete, ver QR, subir comprobante, aprobar o rechazar
- [ ] `feature/retiros`: solicitar, aprobar y pagar
- [ ] `feature/panel-admin`: jugadores, saldos, ajustes con motivo y permisos
- [ ] `feature/copias`: copia diaria cifrada de la base

Lista cuando el cajero trabaje una semana sin abrir el Excel.

## Fase 2. Salas 5vs5

- [ ] `feature/salas`: crear, inscribirse, salir y cancelar con devolución
- [ ] `feature/capitanes`: votación, medalla parecida o elección del admin
- [ ] `feature/vista-draft`: los 10 perfiles juntos mientras se elige en Dota 2
- [ ] `feature/resultados`: ganador, reparto de fichas y racha
- [ ] `feature/historial`: partidas y héroes de cada jugador dentro de la comunidad

Lista cuando 10 jugadores completen una sala con fichas sin valor.

## Fase 3. Torneos

- [ ] `feature/torneos`: inscripción, cupo y premios
- [ ] `feature/tiers`: propuesta automática y ajuste arrastrando
- [ ] `feature/draft-torneo`: ruleta y turnos que se invierten en cada tier
- [ ] `feature/cruces`: grupos, sistema suizo, llaves y siguiente partida automática

## Fase 4. Comunidad

- [ ] Rankings, temporadas y promos con límite por persona y vencimiento
- [ ] Bot de Discord

## Seguridad pendiente

- [ ] Verificación en dos pasos para cajeros y administradores (fase 1)
- [ ] Almacenamiento privado para comprobantes y QR de cobro (fase 1)
- [ ] Límite de solicitudes por jugador (fase 1)
- [ ] Consulta legal antes de usar dinero real

## Decisiones abiertas

1. Fichas que recibe cada ganador de una sala y cuánto queda para la comunidad.
   Cada sala guarda `fichas_por_ganador`; falta el valor habitual.
2. Racha de 3: ¿se regala una ficha no retirable o se convierte una ganada?
   El libro admite las dos.
3. Quiénes manejan dinero y con qué permiso.
4. Desde cuántas fichas un retiro pide dos aprobaciones. Valor provisional: 20.
5. Si el caucaque sirve también como ficha para entrar. Está cargado así, como no retirable.
