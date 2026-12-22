# Base de datos

30 tablas y 2 vistas. El esquema está en `db/schema/` y las migraciones en `db/migrations/`.

## Jugadores y fichas

```mermaid
erDiagram
  medallas ||--o{ jugadores : tiene
  jugadores ||--o{ jugador_roles : prefiere
  roles_juego ||--o{ jugador_roles : es
  jugadores ||--o{ jugador_heroes : usa
  heroes ||--o{ jugador_heroes : es
  jugadores ||--o{ jugador_permisos : recibe
  jugadores ||--o{ recargas : solicita
  paquetes_recarga ||--o{ recargas : compra
  paquetes_recarga ||--|{ paquete_fichas : contiene
  tipos_ficha ||--o{ paquete_fichas : es
  jugadores ||--o{ retiros : solicita
  retiros ||--o{ retiro_aprobaciones : requiere
  jugadores ||--o{ movimientos_ficha : mueve
  tipos_ficha ||--o{ movimientos_ficha : es
  recargas ||--o{ movimientos_ficha : acredita
  retiros ||--o{ movimientos_ficha : descuenta
```

## Salas y partidas

```mermaid
erDiagram
  salas ||--o{ sala_inscripciones : recibe
  jugadores ||--o{ sala_inscripciones : entra
  sala_inscripciones ||--o{ votos_capitan : vota
  salas ||--o| partidas : juega
  partidas ||--o{ partida_jugadores : participan
  jugadores ||--o{ partida_jugadores : juega
  salas ||--o{ movimientos_ficha : reparte
```

## Torneos

```mermaid
erDiagram
  torneos ||--o{ torneo_premios : ofrece
  torneos ||--o{ torneo_inscripciones : recibe
  torneos ||--o{ equipos : tiene
  equipos ||--|{ equipo_jugadores : forman
  torneo_inscripciones ||--o| equipo_jugadores : asignado
  torneos ||--o{ fases : avanza
  fases ||--o{ grupos : divide
  grupos ||--o{ grupo_equipos : reune
  equipos ||--o{ grupo_equipos : integra
  fases ||--o{ cruces : programa
  equipos ||--o{ cruces : disputa
  cruces ||--o{ partidas : juega
```

`configuracion` guarda las reglas generales en una sola fila y `auditoria` registra cambios sensibles.

## Decisiones de diseño

- **El saldo no se guarda.** La vista `saldos` suma `movimientos_ficha`, así que nunca se descuadra.
  Ese libro no se edita ni se borra: un error se corrige con un ajuste que lleva motivo y autor.
- **Una sola puerta para las fichas.** `privado.mover_fichas` bloquea al jugador mientras calcula,
  para que dos operaciones a la vez no gasten la misma ficha.
- **Las fichas especiales son filas** de `tipos_ficha`: crear una no requiere programar.
- **Salas y torneos comparten `partidas`**, y con eso historial y estadísticas.
- **El dinero va en centavos enteros** (900 = 9 Bs) para evitar errores de decimales.

## Datos que parecen repetidos y no lo son

- `recargas.monto_centavos` y `retiros.valor_ficha_centavos`: el precio de ese día.
- `salas.fichas_entrada` y `fichas_por_ganador`: las reglas con las que se inscribieron.
- `torneo_id` en grupos, cruces y equipos: impide mezclar equipos de torneos distintos.
- `partidas.kills_*`: el marcador oficial puede diferir de la suma de kills por jugador.

## Permisos

| Quién | Puede ver | Puede cambiar directamente |
|---|---|---|
| Sin sesión | Nada | Nada |
| Jugador | Comunidad, salas, torneos y su propio dinero | Su Discord y sus roles |
| Cajero | Además, recargas, retiros y movimientos de todos | Nada más |
| Admin y dueño | Además, permisos y auditoría | Nada más |

Aprobar, pagar o registrar resultados se hará con funciones, no escribiendo en las tablas.
Nadie puede aprobar ni pagar su propio dinero, tampoco el dueño.

## Primer dueño

Después de su primer ingreso con Steam, en el editor SQL de Supabase:

```sql
insert into jugador_permisos (jugador_id, permiso)
select id, 'dueno' from jugadores where steam_id64 = 'TU_STEAM_ID64';
```
