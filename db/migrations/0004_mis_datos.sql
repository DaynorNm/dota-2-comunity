ALTER TABLE "jugadores" ADD CONSTRAINT "jugadores_discord_valido" CHECK (char_length("jugadores"."discord_usuario") between 2 and 40);--> statement-breakpoint
-- Guarda todo junto o nada. El orden de la lista es la prioridad.
-- security invoker: valen las políticas del propio jugador.
create function public.guardar_mis_datos(p_discord text, p_roles smallint[])
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.jugadores set discord_usuario = nullif(btrim(p_discord), '') where id = auth.uid();
  if not found then
    raise exception 'El jugador no existe';
  end if;
  delete from public.jugador_roles where jugador_id = auth.uid();
  insert into public.jugador_roles (jugador_id, posicion, prioridad)
  select auth.uid(), r.posicion, r.orden
  from unnest(p_roles) with ordinality as r (posicion, orden);
end $$;--> statement-breakpoint
revoke all on function public.guardar_mis_datos from public, anon;--> statement-breakpoint
grant execute on function public.guardar_mis_datos to authenticated;
