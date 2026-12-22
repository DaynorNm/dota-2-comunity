-- Reemplaza medalla y héroes de una sola vez. Solo la llama la función actualizar-perfil.
create function public.guardar_datos_dota(
  p_jugador uuid,
  p_medalla smallint,
  p_estrellas smallint,
  p_puesto integer,
  p_heroes jsonb
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.jugadores
  set medalla_codigo = p_medalla, estrellas = p_estrellas, puesto_ranking = p_puesto,
    datos_dota_actualizados_en = now()
  where id = p_jugador;
  if not found then
    raise exception 'El jugador no existe';
  end if;

  delete from public.jugador_heroes where jugador_id = p_jugador;
  insert into public.jugador_heroes (jugador_id, heroe_id, partidas, victorias)
  select p_jugador, h.id, h.partidas, h.victorias
  from jsonb_to_recordset(p_heroes) as h (id smallint, partidas integer, victorias integer);
end $$;--> statement-breakpoint
revoke all on function public.guardar_datos_dota from public, anon, authenticated;--> statement-breakpoint
grant execute on function public.guardar_datos_dota to service_role;
