-- Permisos, reglas del libro de fichas, auditoría y vistas.
-- Regla general: el navegador solo lee. Todo lo que mueve dinero o estados
-- pasa por funciones del servidor.

create schema if not exists privado;--> statement-breakpoint
revoke all on schema privado from public;--> statement-breakpoint
grant usage on schema privado to authenticated, service_role;--> statement-breakpoint

alter default privileges revoke execute on functions from public;--> statement-breakpoint
alter default privileges in schema public revoke all on tables from anon, authenticated;--> statement-breakpoint
alter default privileges in schema public revoke execute on functions from anon, authenticated;--> statement-breakpoint
revoke all on all tables in schema public from anon, authenticated;--> statement-breakpoint
grant select, insert, update, delete on all tables in schema public to service_role;--> statement-breakpoint
grant usage, select on all sequences in schema public to service_role;--> statement-breakpoint

create function privado.tiene_permiso(variadic permisos public.permiso[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.jugador_permisos p
    join public.jugadores j on j.id = p.jugador_id
    where p.jugador_id = auth.uid()
      and j.estado = 'activo'
      and (p.permiso = 'dueno' or p.permiso = any (permisos))
  );
$$;--> statement-breakpoint
revoke all on function privado.tiene_permiso(public.permiso[]) from public;--> statement-breakpoint
grant execute on function privado.tiene_permiso(public.permiso[]) to authenticated, service_role;--> statement-breakpoint

-- Lectura para cualquier jugador con sesión.
do $$
declare tabla text;
begin
  foreach tabla in array array[
    'medallas', 'roles_juego', 'heroes', 'jugadores', 'jugador_roles', 'jugador_heroes',
    'tipos_ficha', 'paquetes_recarga', 'paquete_fichas', 'configuracion',
    'salas', 'sala_inscripciones', 'votos_capitan', 'partidas', 'partida_jugadores',
    'torneo_premios', 'torneo_inscripciones', 'equipos', 'equipo_jugadores',
    'fases', 'grupos', 'grupo_equipos', 'cruces'
  ] loop
    execute format('grant select on public.%I to authenticated', tabla);
    execute format('create policy lectura on public.%I for select to authenticated using (true)', tabla);
  end loop;
end $$;--> statement-breakpoint

grant select on public.torneos to authenticated;--> statement-breakpoint
create policy lectura on public.torneos for select to authenticated
  using (estado <> 'borrador' or (select privado.tiene_permiso('admin')));--> statement-breakpoint

-- Dinero: cada quien ve lo suyo; caja y administración ven todo.
grant select on public.recargas, public.retiros, public.retiro_aprobaciones,
  public.movimientos_ficha, public.jugador_permisos, public.auditoria to authenticated;--> statement-breakpoint
create policy lectura on public.recargas for select to authenticated
  using (jugador_id = (select auth.uid()) or (select privado.tiene_permiso('cajero', 'admin')));--> statement-breakpoint
create policy lectura on public.retiros for select to authenticated
  using (jugador_id = (select auth.uid()) or (select privado.tiene_permiso('cajero', 'admin')));--> statement-breakpoint
create policy lectura on public.movimientos_ficha for select to authenticated
  using (jugador_id = (select auth.uid()) or (select privado.tiene_permiso('cajero', 'admin')));--> statement-breakpoint
create policy lectura on public.retiro_aprobaciones for select to authenticated
  using ((select privado.tiene_permiso('cajero', 'admin')));--> statement-breakpoint
create policy lectura on public.jugador_permisos for select to authenticated
  using (jugador_id = (select auth.uid()) or (select privado.tiene_permiso('admin')));--> statement-breakpoint
create policy lectura on public.auditoria for select to authenticated
  using ((select privado.tiene_permiso('admin')));--> statement-breakpoint

-- Lo único que el jugador edita directamente: su Discord y sus roles preferidos.
grant update (discord_usuario) on public.jugadores to authenticated;--> statement-breakpoint
create policy editar_propio on public.jugadores for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));--> statement-breakpoint
grant insert, delete on public.jugador_roles to authenticated;--> statement-breakpoint
grant update (prioridad) on public.jugador_roles to authenticated;--> statement-breakpoint
create policy agregar_propio on public.jugador_roles for insert to authenticated
  with check (jugador_id = (select auth.uid()));--> statement-breakpoint
create policy editar_propio on public.jugador_roles for update to authenticated
  using (jugador_id = (select auth.uid())) with check (jugador_id = (select auth.uid()));--> statement-breakpoint
create policy borrar_propio on public.jugador_roles for delete to authenticated
  using (jugador_id = (select auth.uid()));--> statement-breakpoint

-- El libro de fichas y la auditoría no se corrigen: se agrega un ajuste.
create function privado.solo_agregar() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'La tabla % no permite modificar ni borrar registros', tg_table_name;
end $$;--> statement-breakpoint
create trigger solo_agregar before update or delete on public.movimientos_ficha
  for each row execute function privado.solo_agregar();--> statement-breakpoint
create trigger solo_agregar_truncate before truncate on public.movimientos_ficha
  for each statement execute function privado.solo_agregar();--> statement-breakpoint
create trigger solo_agregar before update or delete on public.auditoria
  for each row execute function privado.solo_agregar();--> statement-breakpoint
create trigger solo_agregar_truncate before truncate on public.auditoria
  for each statement execute function privado.solo_agregar();--> statement-breakpoint

-- Única puerta para mover fichas. Bloquea la fila del jugador para que dos
-- operaciones simultáneas no gasten la misma ficha.
create function privado.mover_fichas(
  p_jugador uuid,
  p_tipo text,
  p_cantidad integer,
  p_concepto public.concepto_movimiento,
  p_origen uuid default null,
  p_nota text default null,
  p_actor uuid default null
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_saldo bigint;
  v_id bigint;
begin
  perform 1 from public.jugadores where id = p_jugador for update;
  if not found then
    raise exception 'El jugador no existe';
  end if;

  if p_concepto = 'retiro' and not exists (
    select 1 from public.tipos_ficha where codigo = p_tipo and retirable
  ) then
    raise exception 'Las fichas de tipo % no se pueden retirar', p_tipo;
  end if;

  if p_cantidad < 0 then
    select coalesce(sum(cantidad), 0) into v_saldo
    from public.movimientos_ficha
    where jugador_id = p_jugador and tipo_ficha = p_tipo;
    if v_saldo + p_cantidad < 0 then
      raise exception 'Saldo insuficiente: tiene % y necesita %', v_saldo, -p_cantidad;
    end if;
  end if;

  insert into public.movimientos_ficha
    (jugador_id, tipo_ficha, cantidad, concepto, recarga_id, retiro_id, sala_id, torneo_id, nota, creado_por)
  values (
    p_jugador, p_tipo, p_cantidad, p_concepto,
    case when p_concepto = 'recarga' then p_origen end,
    case when p_concepto in ('retiro', 'devolucion_retiro') then p_origen end,
    case when p_concepto in ('inscripcion_sala', 'devolucion_sala', 'premio_sala', 'racha') then p_origen end,
    case when p_concepto in ('inscripcion_torneo', 'devolucion_torneo', 'premio_torneo') then p_origen end,
    p_nota, p_actor
  ) returning id into v_id;
  return v_id;
end $$;--> statement-breakpoint
revoke all on function privado.mover_fichas from public;--> statement-breakpoint

create function privado.validar_aprobacion_retiro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.retiros where id = new.retiro_id and jugador_id = new.aprobador_id) then
    raise exception 'Nadie puede aprobar su propio retiro';
  end if;
  return new;
end $$;--> statement-breakpoint
create trigger validar before insert or update on public.retiro_aprobaciones
  for each row execute function privado.validar_aprobacion_retiro();--> statement-breakpoint

create function privado.validar_partida() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.cruce_id is not null and not exists (
    select 1 from public.cruces
    where id = new.cruce_id and new.equipo_radiant_id in (equipo_a_id, equipo_b_id)
  ) then
    raise exception 'El equipo Radiant no pertenece a este cruce';
  end if;
  return new;
end $$;--> statement-breakpoint
create trigger validar before insert or update on public.partidas
  for each row execute function privado.validar_partida();--> statement-breakpoint

create function privado.auditar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.auditoria (actor_id, tabla, operacion, antes, despues)
  values (
    auth.uid(), tg_table_name, tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  return null;
end $$;--> statement-breakpoint
do $$
declare tabla text;
begin
  foreach tabla in array array[
    'jugador_permisos', 'tipos_ficha', 'paquetes_recarga', 'paquete_fichas', 'configuracion',
    'recargas', 'retiros', 'retiro_aprobaciones', 'salas', 'torneos', 'partidas'
  ] loop
    execute format(
      'create trigger auditar after insert or update or delete on public.%I for each row execute function privado.auditar()',
      tabla
    );
  end loop;
end $$;--> statement-breakpoint
revoke all on function privado.solo_agregar, privado.validar_aprobacion_retiro,
  privado.validar_partida, privado.auditar from public;--> statement-breakpoint

-- security_invoker: las vistas respetan los permisos de quien consulta.
create view public.saldos with (security_invoker = true) as
select jugador_id, tipo_ficha, sum(cantidad)::integer as cantidad
from public.movimientos_ficha
group by jugador_id, tipo_ficha;--> statement-breakpoint

-- Orden sugerido: victorias, diferencia de kills, menor tiempo ganando.
-- El enfrentamiento directo se resuelve en la aplicación, solo entre empatados.
create view public.tabla_posiciones with (security_invoker = true) as
with lados as (
  select c.torneo_id, c.fase_id, c.grupo_id, l.equipo_id, p.duracion_segundos,
    (p.ganador = 'radiant') = (p.equipo_radiant_id = l.equipo_id) as gano,
    case when p.equipo_radiant_id = l.equipo_id then p.kills_radiant else p.kills_dire end as a_favor,
    case when p.equipo_radiant_id = l.equipo_id then p.kills_dire else p.kills_radiant end as en_contra
  from public.partidas p
  join public.cruces c on c.id = p.cruce_id
  cross join lateral (values (c.equipo_a_id), (c.equipo_b_id)) as l (equipo_id)
  where p.ganador is not null
)
select torneo_id, fase_id, grupo_id, equipo_id,
  count(*)::integer as jugadas,
  (count(*) filter (where gano))::integer as victorias,
  (count(*) filter (where not gano))::integer as derrotas,
  sum(a_favor - en_contra)::integer as diferencia_kills,
  (avg(duracion_segundos) filter (where gano))::integer as segundos_promedio_ganando
from lados
group by torneo_id, fase_id, grupo_id, equipo_id;--> statement-breakpoint

grant select on public.saldos, public.tabla_posiciones to authenticated, service_role;
