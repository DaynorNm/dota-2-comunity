CREATE TYPE "public"."bando" AS ENUM('radiant', 'dire');--> statement-breakpoint
CREATE TYPE "public"."concepto_movimiento" AS ENUM('recarga', 'retiro', 'devolucion_retiro', 'inscripcion_sala', 'devolucion_sala', 'premio_sala', 'racha', 'inscripcion_torneo', 'devolucion_torneo', 'premio_torneo', 'ajuste');--> statement-breakpoint
CREATE TYPE "public"."estado_cruce" AS ENUM('pendiente', 'en_juego', 'finalizado');--> statement-breakpoint
CREATE TYPE "public"."estado_jugador" AS ENUM('activo', 'suspendido');--> statement-breakpoint
CREATE TYPE "public"."estado_recarga" AS ENUM('pendiente', 'aprobada', 'rechazada');--> statement-breakpoint
CREATE TYPE "public"."estado_retiro" AS ENUM('solicitado', 'aprobado', 'pagado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."estado_sala" AS ENUM('abierta', 'eligiendo_capitanes', 'en_juego', 'finalizada', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."estado_torneo" AS ENUM('borrador', 'inscripcion', 'armando_tiers', 'draft', 'en_juego', 'finalizado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."metodo_capitanes" AS ENUM('votacion', 'medalla', 'admin');--> statement-breakpoint
CREATE TYPE "public"."modo_juego" AS ENUM('seleccion_inmortal', 'modo_capitan');--> statement-breakpoint
CREATE TYPE "public"."permiso" AS ENUM('moderador', 'cajero', 'admin', 'dueno');--> statement-breakpoint
CREATE TYPE "public"."tipo_fase" AS ENUM('grupos', 'suizo', 'eliminacion');--> statement-breakpoint
CREATE TABLE "movimientos_ficha" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "movimientos_ficha_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"jugador_id" uuid NOT NULL,
	"tipo_ficha" text NOT NULL,
	"cantidad" integer NOT NULL,
	"concepto" "concepto_movimiento" NOT NULL,
	"recarga_id" uuid,
	"retiro_id" uuid,
	"sala_id" uuid,
	"torneo_id" uuid,
	"nota" text,
	"creado_por" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "movimientos_signo_valido" CHECK (case
        when "movimientos_ficha"."concepto" in ('retiro', 'inscripcion_sala', 'inscripcion_torneo') then "movimientos_ficha"."cantidad" < 0
        when "movimientos_ficha"."concepto" in ('racha', 'ajuste') then "movimientos_ficha"."cantidad" <> 0
        else "movimientos_ficha"."cantidad" > 0
      end),
	CONSTRAINT "movimientos_origen_valido" CHECK (num_nonnulls("movimientos_ficha"."recarga_id", "movimientos_ficha"."retiro_id", "movimientos_ficha"."sala_id", "movimientos_ficha"."torneo_id") = (case when "movimientos_ficha"."concepto" = 'ajuste' then 0 else 1 end)
      and case
        when "movimientos_ficha"."concepto" = 'recarga' then "movimientos_ficha"."recarga_id" is not null
        when "movimientos_ficha"."concepto" in ('retiro', 'devolucion_retiro') then "movimientos_ficha"."retiro_id" is not null
        when "movimientos_ficha"."concepto" in ('inscripcion_sala', 'devolucion_sala', 'premio_sala', 'racha') then "movimientos_ficha"."sala_id" is not null
        when "movimientos_ficha"."concepto" in ('inscripcion_torneo', 'devolucion_torneo', 'premio_torneo') then "movimientos_ficha"."torneo_id" is not null
        else "movimientos_ficha"."nota" is not null and "movimientos_ficha"."creado_por" is not null
      end)
);
--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "paquete_fichas" (
	"paquete_id" uuid NOT NULL,
	"tipo_ficha" text NOT NULL,
	"cantidad" smallint NOT NULL,
	CONSTRAINT "paquete_fichas_paquete_id_tipo_ficha_pk" PRIMARY KEY("paquete_id","tipo_ficha"),
	CONSTRAINT "paquete_fichas_cantidad_valida" CHECK ("paquete_fichas"."cantidad" > 0)
);
--> statement-breakpoint
ALTER TABLE "paquete_fichas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "paquetes_recarga" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"precio_centavos" integer NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paquetes_recarga_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "paquetes_recarga_precio_valido" CHECK ("paquetes_recarga"."precio_centavos" > 0)
);
--> statement-breakpoint
ALTER TABLE "paquetes_recarga" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "recargas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jugador_id" uuid NOT NULL,
	"paquete_id" uuid NOT NULL,
	"cantidad" smallint DEFAULT 1 NOT NULL,
	"monto_centavos" integer NOT NULL,
	"numero_operacion" text NOT NULL,
	"comprobante_ruta" text NOT NULL,
	"estado" "estado_recarga" DEFAULT 'pendiente' NOT NULL,
	"revisado_por" uuid,
	"revisado_en" timestamp with time zone,
	"motivo_rechazo" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recargas_montos_validos" CHECK ("recargas"."cantidad" > 0 and "recargas"."monto_centavos" > 0),
	CONSTRAINT "recargas_revision_completa" CHECK (("recargas"."estado" = 'pendiente') = ("recargas"."revisado_por" is null) and ("recargas"."revisado_por" is null) = ("recargas"."revisado_en" is null)),
	CONSTRAINT "recargas_no_autoaprobada" CHECK ("recargas"."revisado_por" <> "recargas"."jugador_id"),
	CONSTRAINT "recargas_rechazo_con_motivo" CHECK ("recargas"."estado" <> 'rechazada' or "recargas"."motivo_rechazo" is not null)
);
--> statement-breakpoint
ALTER TABLE "recargas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "retiro_aprobaciones" (
	"retiro_id" uuid NOT NULL,
	"aprobador_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "retiro_aprobaciones_retiro_id_aprobador_id_pk" PRIMARY KEY("retiro_id","aprobador_id")
);
--> statement-breakpoint
ALTER TABLE "retiro_aprobaciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "retiros" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jugador_id" uuid NOT NULL,
	"fichas" smallint NOT NULL,
	"valor_ficha_centavos" integer NOT NULL,
	"qr_cobro_ruta" text NOT NULL,
	"estado" "estado_retiro" DEFAULT 'solicitado' NOT NULL,
	"pagado_por" uuid,
	"pagado_en" timestamp with time zone,
	"motivo_rechazo" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "retiros_montos_validos" CHECK ("retiros"."fichas" > 0 and "retiros"."valor_ficha_centavos" > 0),
	CONSTRAINT "retiros_pago_completo" CHECK (("retiros"."estado" = 'pagado') = ("retiros"."pagado_por" is not null) and ("retiros"."pagado_por" is null) = ("retiros"."pagado_en" is null)),
	CONSTRAINT "retiros_no_autopagado" CHECK ("retiros"."pagado_por" <> "retiros"."jugador_id"),
	CONSTRAINT "retiros_rechazo_con_motivo" CHECK ("retiros"."estado" <> 'rechazado' or "retiros"."motivo_rechazo" is not null)
);
--> statement-breakpoint
ALTER TABLE "retiros" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tipos_ficha" (
	"codigo" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text NOT NULL,
	"retirable" boolean NOT NULL,
	"premio_extra" smallint DEFAULT 0 NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "tipos_ficha_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "tipos_ficha_premio_extra_valido" CHECK ("tipos_ficha"."premio_extra" >= 0)
);
--> statement-breakpoint
ALTER TABLE "tipos_ficha" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "heroes" (
	"id" smallint PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"nombre_interno" text NOT NULL,
	CONSTRAINT "heroes_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "heroes_nombre_interno_unique" UNIQUE("nombre_interno")
);
--> statement-breakpoint
ALTER TABLE "heroes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "jugador_heroes" (
	"jugador_id" uuid NOT NULL,
	"heroe_id" smallint NOT NULL,
	"partidas" integer NOT NULL,
	"victorias" integer NOT NULL,
	CONSTRAINT "jugador_heroes_jugador_id_heroe_id_pk" PRIMARY KEY("jugador_id","heroe_id"),
	CONSTRAINT "jugador_heroes_valido" CHECK ("jugador_heroes"."victorias" >= 0 and "jugador_heroes"."partidas" >= "jugador_heroes"."victorias")
);
--> statement-breakpoint
ALTER TABLE "jugador_heroes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "jugador_permisos" (
	"jugador_id" uuid NOT NULL,
	"permiso" "permiso" NOT NULL,
	"otorgado_por" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jugador_permisos_jugador_id_permiso_pk" PRIMARY KEY("jugador_id","permiso")
);
--> statement-breakpoint
ALTER TABLE "jugador_permisos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "jugador_roles" (
	"jugador_id" uuid NOT NULL,
	"posicion" smallint NOT NULL,
	"prioridad" smallint NOT NULL,
	CONSTRAINT "jugador_roles_jugador_id_posicion_pk" PRIMARY KEY("jugador_id","posicion"),
	CONSTRAINT "jugador_roles_prioridad_unica" UNIQUE("jugador_id","prioridad"),
	CONSTRAINT "jugador_roles_prioridad_valida" CHECK ("jugador_roles"."prioridad" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "jugador_roles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "jugadores" (
	"id" uuid PRIMARY KEY NOT NULL,
	"steam_id64" text NOT NULL,
	"nombre" text NOT NULL,
	"avatar_url" text,
	"discord_usuario" text,
	"medalla_codigo" smallint,
	"estrellas" smallint,
	"puesto_ranking" integer,
	"estado" "estado_jugador" DEFAULT 'activo' NOT NULL,
	"mayor_edad_confirmada_en" timestamp with time zone,
	"datos_dota_actualizados_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jugadores_steam_id64_unique" UNIQUE("steam_id64"),
	CONSTRAINT "jugadores_steam_id64_valido" CHECK ("jugadores"."steam_id64" ~ '^7656[0-9]{13}$'),
	CONSTRAINT "jugadores_estrellas_validas" CHECK ("jugadores"."estrellas" between 0 and 5)
);
--> statement-breakpoint
ALTER TABLE "jugadores" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "medallas" (
	"codigo" smallint PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	CONSTRAINT "medallas_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
ALTER TABLE "medallas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "roles_juego" (
	"posicion" smallint PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	CONSTRAINT "roles_juego_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
ALTER TABLE "roles_juego" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "partida_jugadores" (
	"partida_id" uuid NOT NULL,
	"jugador_id" uuid NOT NULL,
	"bando" "bando" NOT NULL,
	"es_capitan" boolean DEFAULT false NOT NULL,
	"posicion" smallint,
	"heroe_id" smallint,
	"kills" smallint,
	"muertes" smallint,
	"asistencias" smallint,
	CONSTRAINT "partida_jugadores_partida_id_jugador_id_pk" PRIMARY KEY("partida_id","jugador_id")
);
--> statement-breakpoint
ALTER TABLE "partida_jugadores" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "partidas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sala_id" uuid,
	"cruce_id" uuid,
	"numero" smallint DEFAULT 1 NOT NULL,
	"equipo_radiant_id" uuid,
	"dota_match_id" bigint,
	"ganador" "bando",
	"kills_radiant" smallint,
	"kills_dire" smallint,
	"duracion_segundos" integer,
	"finalizada_en" timestamp with time zone,
	"registrada_por" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "partidas_sala_id_unique" UNIQUE("sala_id"),
	CONSTRAINT "partidas_dota_match_id_unique" UNIQUE("dota_match_id"),
	CONSTRAINT "partidas_un_solo_origen" CHECK (num_nonnulls("partidas"."sala_id", "partidas"."cruce_id") = 1),
	CONSTRAINT "partidas_equipo_solo_torneo" CHECK (("partidas"."cruce_id" is null) = ("partidas"."equipo_radiant_id" is null)),
	CONSTRAINT "partidas_resultado_completo" CHECK (("partidas"."ganador" is null) = ("partidas"."finalizada_en" is null) and ("partidas"."ganador" is null) = ("partidas"."registrada_por" is null)),
	CONSTRAINT "partidas_torneo_con_marcador" CHECK ("partidas"."cruce_id" is null or "partidas"."ganador" is null or num_nulls("partidas"."kills_radiant", "partidas"."kills_dire", "partidas"."duracion_segundos") = 0),
	CONSTRAINT "partidas_valores_validos" CHECK ("partidas"."numero" between 1 and 5 and "partidas"."kills_radiant" >= 0 and "partidas"."kills_dire" >= 0 and "partidas"."duracion_segundos" > 0)
);
--> statement-breakpoint
ALTER TABLE "partidas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sala_inscripciones" (
	"sala_id" uuid NOT NULL,
	"jugador_id" uuid NOT NULL,
	"tipo_ficha" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sala_inscripciones_sala_id_jugador_id_pk" PRIMARY KEY("sala_id","jugador_id")
);
--> statement-breakpoint
ALTER TABLE "sala_inscripciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "salas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"modo" "modo_juego" NOT NULL,
	"metodo_capitanes" "metodo_capitanes" NOT NULL,
	"estado" "estado_sala" DEFAULT 'abierta' NOT NULL,
	"fichas_entrada" smallint NOT NULL,
	"fichas_por_ganador" smallint NOT NULL,
	"creado_por" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "salas_premio_cubierto" CHECK ("salas"."fichas_entrada" >= 0 and "salas"."fichas_por_ganador" >= 0 and "salas"."fichas_por_ganador" <= "salas"."fichas_entrada" * 2)
);
--> statement-breakpoint
ALTER TABLE "salas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "votos_capitan" (
	"sala_id" uuid NOT NULL,
	"votante_id" uuid NOT NULL,
	"opcion" smallint NOT NULL,
	"candidato_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "votos_capitan_sala_id_votante_id_opcion_pk" PRIMARY KEY("sala_id","votante_id","opcion"),
	CONSTRAINT "votos_capitan_sin_repetir" UNIQUE("sala_id","votante_id","candidato_id"),
	CONSTRAINT "votos_capitan_opcion_valida" CHECK ("votos_capitan"."opcion" in (1, 2))
);
--> statement-breakpoint
ALTER TABLE "votos_capitan" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auditoria_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"actor_id" uuid,
	"tabla" text NOT NULL,
	"operacion" text NOT NULL,
	"antes" jsonb,
	"despues" jsonb,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "auditoria" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "configuracion" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"valor_retiro_centavos" integer NOT NULL,
	"retiro_minimo_fichas" smallint NOT NULL,
	"fichas_doble_aprobacion" smallint NOT NULL,
	"victorias_racha" smallint NOT NULL,
	CONSTRAINT "configuracion_una_fila" CHECK ("configuracion"."id" = 1),
	CONSTRAINT "configuracion_valores_validos" CHECK ("configuracion"."valor_retiro_centavos" > 0 and "configuracion"."retiro_minimo_fichas" > 0 and "configuracion"."fichas_doble_aprobacion" > 0 and "configuracion"."victorias_racha" > 1)
);
--> statement-breakpoint
ALTER TABLE "configuracion" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cruces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"torneo_id" uuid NOT NULL,
	"fase_id" uuid NOT NULL,
	"grupo_id" uuid,
	"ronda" smallint NOT NULL,
	"posicion" smallint NOT NULL,
	"equipo_a_id" uuid,
	"equipo_b_id" uuid,
	"mejor_de" smallint DEFAULT 1 NOT NULL,
	"estado" "estado_cruce" DEFAULT 'pendiente' NOT NULL,
	CONSTRAINT "cruces_posicion_unica" UNIQUE NULLS NOT DISTINCT("fase_id","grupo_id","ronda","posicion"),
	CONSTRAINT "cruces_equipos_distintos" CHECK ("cruces"."equipo_a_id" <> "cruces"."equipo_b_id"),
	CONSTRAINT "cruces_mejor_de_valido" CHECK ("cruces"."mejor_de" in (1, 3, 5)),
	CONSTRAINT "cruces_con_equipos_para_jugar" CHECK ("cruces"."estado" = 'pendiente' or ("cruces"."equipo_a_id" is not null and "cruces"."equipo_b_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "cruces" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "equipo_jugadores" (
	"torneo_id" uuid NOT NULL,
	"jugador_id" uuid NOT NULL,
	"equipo_id" uuid NOT NULL,
	"es_capitan" boolean DEFAULT false NOT NULL,
	"orden_eleccion" smallint,
	CONSTRAINT "equipo_jugadores_torneo_id_jugador_id_pk" PRIMARY KEY("torneo_id","jugador_id"),
	CONSTRAINT "equipo_jugadores_turno_unico" UNIQUE("torneo_id","orden_eleccion"),
	CONSTRAINT "equipo_jugadores_capitan_sin_turno" CHECK (not ("equipo_jugadores"."es_capitan" and "equipo_jugadores"."orden_eleccion" is not null))
);
--> statement-breakpoint
ALTER TABLE "equipo_jugadores" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "equipos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"torneo_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"bandera_url" text,
	"orden_sorteo" smallint,
	CONSTRAINT "equipos_id_torneo_unico" UNIQUE("id","torneo_id"),
	CONSTRAINT "equipos_nombre_unico" UNIQUE("torneo_id","nombre"),
	CONSTRAINT "equipos_sorteo_unico" UNIQUE("torneo_id","orden_sorteo")
);
--> statement-breakpoint
ALTER TABLE "equipos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "fases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"torneo_id" uuid NOT NULL,
	"numero" smallint NOT NULL,
	"tipo" "tipo_fase" NOT NULL,
	CONSTRAINT "fases_id_torneo_unico" UNIQUE("id","torneo_id"),
	CONSTRAINT "fases_numero_unico" UNIQUE("torneo_id","numero")
);
--> statement-breakpoint
ALTER TABLE "fases" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "grupo_equipos" (
	"grupo_id" uuid NOT NULL,
	"equipo_id" uuid NOT NULL,
	"torneo_id" uuid NOT NULL,
	CONSTRAINT "grupo_equipos_grupo_id_equipo_id_pk" PRIMARY KEY("grupo_id","equipo_id")
);
--> statement-breakpoint
ALTER TABLE "grupo_equipos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "grupos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fase_id" uuid NOT NULL,
	"torneo_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	CONSTRAINT "grupos_id_fase_torneo_unico" UNIQUE("id","fase_id","torneo_id"),
	CONSTRAINT "grupos_id_torneo_unico" UNIQUE("id","torneo_id"),
	CONSTRAINT "grupos_nombre_unico" UNIQUE("fase_id","nombre")
);
--> statement-breakpoint
ALTER TABLE "grupos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "torneo_inscripciones" (
	"torneo_id" uuid NOT NULL,
	"jugador_id" uuid NOT NULL,
	"tipo_ficha" text NOT NULL,
	"tier" smallint,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "torneo_inscripciones_torneo_id_jugador_id_pk" PRIMARY KEY("torneo_id","jugador_id"),
	CONSTRAINT "torneo_inscripciones_tier_valido" CHECK ("torneo_inscripciones"."tier" between 1 and 5)
);
--> statement-breakpoint
ALTER TABLE "torneo_inscripciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "torneo_premios" (
	"torneo_id" uuid NOT NULL,
	"puesto" smallint NOT NULL,
	"fichas_por_jugador" smallint NOT NULL,
	CONSTRAINT "torneo_premios_torneo_id_puesto_pk" PRIMARY KEY("torneo_id","puesto"),
	CONSTRAINT "torneo_premios_validos" CHECK ("torneo_premios"."puesto" > 0 and "torneo_premios"."fichas_por_jugador" > 0)
);
--> statement-breakpoint
ALTER TABLE "torneo_premios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "torneos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"modo" "modo_juego" NOT NULL,
	"estado" "estado_torneo" DEFAULT 'borrador' NOT NULL,
	"fichas_entrada" smallint NOT NULL,
	"cupo_maximo" smallint,
	"inscripcion_cierra_en" timestamp with time zone,
	"empieza_en" timestamp with time zone,
	"creado_por" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "torneos_valores_validos" CHECK ("torneos"."fichas_entrada" >= 0 and "torneos"."cupo_maximo" >= 10)
);
--> statement-breakpoint
ALTER TABLE "torneos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_tipo_ficha_tipos_ficha_codigo_fk" FOREIGN KEY ("tipo_ficha") REFERENCES "public"."tipos_ficha"("codigo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_recarga_id_recargas_id_fk" FOREIGN KEY ("recarga_id") REFERENCES "public"."recargas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_retiro_id_retiros_id_fk" FOREIGN KEY ("retiro_id") REFERENCES "public"."retiros"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_sala_id_salas_id_fk" FOREIGN KEY ("sala_id") REFERENCES "public"."salas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_torneo_id_torneos_id_fk" FOREIGN KEY ("torneo_id") REFERENCES "public"."torneos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimientos_ficha" ADD CONSTRAINT "movimientos_ficha_creado_por_jugadores_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paquete_fichas" ADD CONSTRAINT "paquete_fichas_paquete_id_paquetes_recarga_id_fk" FOREIGN KEY ("paquete_id") REFERENCES "public"."paquetes_recarga"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paquete_fichas" ADD CONSTRAINT "paquete_fichas_tipo_ficha_tipos_ficha_codigo_fk" FOREIGN KEY ("tipo_ficha") REFERENCES "public"."tipos_ficha"("codigo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recargas" ADD CONSTRAINT "recargas_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recargas" ADD CONSTRAINT "recargas_paquete_id_paquetes_recarga_id_fk" FOREIGN KEY ("paquete_id") REFERENCES "public"."paquetes_recarga"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recargas" ADD CONSTRAINT "recargas_revisado_por_jugadores_id_fk" FOREIGN KEY ("revisado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retiro_aprobaciones" ADD CONSTRAINT "retiro_aprobaciones_retiro_id_retiros_id_fk" FOREIGN KEY ("retiro_id") REFERENCES "public"."retiros"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retiro_aprobaciones" ADD CONSTRAINT "retiro_aprobaciones_aprobador_id_jugadores_id_fk" FOREIGN KEY ("aprobador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retiros" ADD CONSTRAINT "retiros_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retiros" ADD CONSTRAINT "retiros_pagado_por_jugadores_id_fk" FOREIGN KEY ("pagado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_heroes" ADD CONSTRAINT "jugador_heroes_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_heroes" ADD CONSTRAINT "jugador_heroes_heroe_id_heroes_id_fk" FOREIGN KEY ("heroe_id") REFERENCES "public"."heroes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_permisos" ADD CONSTRAINT "jugador_permisos_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_permisos" ADD CONSTRAINT "jugador_permisos_otorgado_por_jugadores_id_fk" FOREIGN KEY ("otorgado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_roles" ADD CONSTRAINT "jugador_roles_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugador_roles" ADD CONSTRAINT "jugador_roles_posicion_roles_juego_posicion_fk" FOREIGN KEY ("posicion") REFERENCES "public"."roles_juego"("posicion") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugadores" ADD CONSTRAINT "jugadores_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jugadores" ADD CONSTRAINT "jugadores_medalla_codigo_medallas_codigo_fk" FOREIGN KEY ("medalla_codigo") REFERENCES "public"."medallas"("codigo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partida_jugadores" ADD CONSTRAINT "partida_jugadores_partida_id_partidas_id_fk" FOREIGN KEY ("partida_id") REFERENCES "public"."partidas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partida_jugadores" ADD CONSTRAINT "partida_jugadores_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partida_jugadores" ADD CONSTRAINT "partida_jugadores_posicion_roles_juego_posicion_fk" FOREIGN KEY ("posicion") REFERENCES "public"."roles_juego"("posicion") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partida_jugadores" ADD CONSTRAINT "partida_jugadores_heroe_id_heroes_id_fk" FOREIGN KEY ("heroe_id") REFERENCES "public"."heroes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partidas" ADD CONSTRAINT "partidas_sala_id_salas_id_fk" FOREIGN KEY ("sala_id") REFERENCES "public"."salas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partidas" ADD CONSTRAINT "partidas_cruce_id_cruces_id_fk" FOREIGN KEY ("cruce_id") REFERENCES "public"."cruces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partidas" ADD CONSTRAINT "partidas_equipo_radiant_id_equipos_id_fk" FOREIGN KEY ("equipo_radiant_id") REFERENCES "public"."equipos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partidas" ADD CONSTRAINT "partidas_registrada_por_jugadores_id_fk" FOREIGN KEY ("registrada_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sala_inscripciones" ADD CONSTRAINT "sala_inscripciones_sala_id_salas_id_fk" FOREIGN KEY ("sala_id") REFERENCES "public"."salas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sala_inscripciones" ADD CONSTRAINT "sala_inscripciones_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sala_inscripciones" ADD CONSTRAINT "sala_inscripciones_tipo_ficha_tipos_ficha_codigo_fk" FOREIGN KEY ("tipo_ficha") REFERENCES "public"."tipos_ficha"("codigo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salas" ADD CONSTRAINT "salas_creado_por_jugadores_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votos_capitan" ADD CONSTRAINT "votos_capitan_votante_fk" FOREIGN KEY ("sala_id","votante_id") REFERENCES "public"."sala_inscripciones"("sala_id","jugador_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votos_capitan" ADD CONSTRAINT "votos_capitan_candidato_fk" FOREIGN KEY ("sala_id","candidato_id") REFERENCES "public"."sala_inscripciones"("sala_id","jugador_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruces" ADD CONSTRAINT "cruces_fase_fk" FOREIGN KEY ("fase_id","torneo_id") REFERENCES "public"."fases"("id","torneo_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruces" ADD CONSTRAINT "cruces_grupo_fk" FOREIGN KEY ("grupo_id","fase_id","torneo_id") REFERENCES "public"."grupos"("id","fase_id","torneo_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruces" ADD CONSTRAINT "cruces_equipo_a_fk" FOREIGN KEY ("equipo_a_id","torneo_id") REFERENCES "public"."equipos"("id","torneo_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruces" ADD CONSTRAINT "cruces_equipo_b_fk" FOREIGN KEY ("equipo_b_id","torneo_id") REFERENCES "public"."equipos"("id","torneo_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipo_jugadores" ADD CONSTRAINT "equipo_jugadores_inscripcion_fk" FOREIGN KEY ("torneo_id","jugador_id") REFERENCES "public"."torneo_inscripciones"("torneo_id","jugador_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipo_jugadores" ADD CONSTRAINT "equipo_jugadores_equipo_fk" FOREIGN KEY ("equipo_id","torneo_id") REFERENCES "public"."equipos"("id","torneo_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipos" ADD CONSTRAINT "equipos_torneo_id_torneos_id_fk" FOREIGN KEY ("torneo_id") REFERENCES "public"."torneos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fases" ADD CONSTRAINT "fases_torneo_id_torneos_id_fk" FOREIGN KEY ("torneo_id") REFERENCES "public"."torneos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupo_equipos" ADD CONSTRAINT "grupo_equipos_grupo_fk" FOREIGN KEY ("grupo_id","torneo_id") REFERENCES "public"."grupos"("id","torneo_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupo_equipos" ADD CONSTRAINT "grupo_equipos_equipo_fk" FOREIGN KEY ("equipo_id","torneo_id") REFERENCES "public"."equipos"("id","torneo_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_fase_fk" FOREIGN KEY ("fase_id","torneo_id") REFERENCES "public"."fases"("id","torneo_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "torneo_inscripciones" ADD CONSTRAINT "torneo_inscripciones_torneo_id_torneos_id_fk" FOREIGN KEY ("torneo_id") REFERENCES "public"."torneos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "torneo_inscripciones" ADD CONSTRAINT "torneo_inscripciones_jugador_id_jugadores_id_fk" FOREIGN KEY ("jugador_id") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "torneo_inscripciones" ADD CONSTRAINT "torneo_inscripciones_tipo_ficha_tipos_ficha_codigo_fk" FOREIGN KEY ("tipo_ficha") REFERENCES "public"."tipos_ficha"("codigo") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "torneo_premios" ADD CONSTRAINT "torneo_premios_torneo_id_torneos_id_fk" FOREIGN KEY ("torneo_id") REFERENCES "public"."torneos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "torneos" ADD CONSTRAINT "torneos_creado_por_jugadores_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."jugadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "movimientos_saldo_idx" ON "movimientos_ficha" USING btree ("jugador_id","tipo_ficha");--> statement-breakpoint
CREATE INDEX "movimientos_sala_idx" ON "movimientos_ficha" USING btree ("sala_id");--> statement-breakpoint
CREATE INDEX "movimientos_torneo_idx" ON "movimientos_ficha" USING btree ("torneo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_recarga_unica" ON "movimientos_ficha" USING btree ("recarga_id","tipo_ficha");--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_retiro_unico" ON "movimientos_ficha" USING btree ("retiro_id","tipo_ficha","concepto");--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_premio_sala_unico" ON "movimientos_ficha" USING btree ("sala_id","jugador_id","tipo_ficha","concepto") WHERE "movimientos_ficha"."concepto" in ('premio_sala', 'racha');--> statement-breakpoint
CREATE UNIQUE INDEX "movimientos_premio_torneo_unico" ON "movimientos_ficha" USING btree ("torneo_id","jugador_id","tipo_ficha") WHERE "movimientos_ficha"."concepto" = 'premio_torneo';--> statement-breakpoint
CREATE UNIQUE INDEX "recargas_operacion_unica" ON "recargas" USING btree ("numero_operacion") WHERE "recargas"."estado" <> 'rechazada';--> statement-breakpoint
CREATE INDEX "recargas_jugador_idx" ON "recargas" USING btree ("jugador_id","creado_en");--> statement-breakpoint
CREATE INDEX "recargas_pendientes_idx" ON "recargas" USING btree ("creado_en") WHERE "recargas"."estado" = 'pendiente';--> statement-breakpoint
CREATE INDEX "retiros_jugador_idx" ON "retiros" USING btree ("jugador_id","creado_en");--> statement-breakpoint
CREATE INDEX "retiros_abiertos_idx" ON "retiros" USING btree ("creado_en") WHERE "retiros"."estado" in ('solicitado', 'aprobado');--> statement-breakpoint
CREATE INDEX "jugadores_medalla_idx" ON "jugadores" USING btree ("medalla_codigo");--> statement-breakpoint
CREATE INDEX "partida_jugadores_jugador_idx" ON "partida_jugadores" USING btree ("jugador_id");--> statement-breakpoint
CREATE UNIQUE INDEX "partida_jugadores_un_capitan" ON "partida_jugadores" USING btree ("partida_id","bando") WHERE "partida_jugadores"."es_capitan";--> statement-breakpoint
CREATE UNIQUE INDEX "partida_jugadores_heroe_unico" ON "partida_jugadores" USING btree ("partida_id","heroe_id");--> statement-breakpoint
CREATE UNIQUE INDEX "partidas_cruce_numero_unico" ON "partidas" USING btree ("cruce_id","numero");--> statement-breakpoint
CREATE INDEX "sala_inscripciones_jugador_idx" ON "sala_inscripciones" USING btree ("jugador_id");--> statement-breakpoint
CREATE INDEX "salas_estado_idx" ON "salas" USING btree ("estado","creado_en");--> statement-breakpoint
CREATE INDEX "auditoria_tabla_idx" ON "auditoria" USING btree ("tabla","creado_en");--> statement-breakpoint
CREATE INDEX "cruces_pendientes_idx" ON "cruces" USING btree ("torneo_id","estado");--> statement-breakpoint
CREATE UNIQUE INDEX "equipo_jugadores_un_capitan" ON "equipo_jugadores" USING btree ("equipo_id") WHERE "equipo_jugadores"."es_capitan";--> statement-breakpoint
CREATE INDEX "equipo_jugadores_equipo_idx" ON "equipo_jugadores" USING btree ("equipo_id");--> statement-breakpoint
CREATE INDEX "torneo_inscripciones_jugador_idx" ON "torneo_inscripciones" USING btree ("jugador_id");--> statement-breakpoint
CREATE INDEX "torneos_estado_idx" ON "torneos" USING btree ("estado","empieza_en");