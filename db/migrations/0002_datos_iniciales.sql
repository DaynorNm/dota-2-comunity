insert into medallas (codigo, nombre) values
  (1, 'Heraldo'), (2, 'Guardián'), (3, 'Cruzado'), (4, 'Arconte'),
  (5, 'Leyenda'), (6, 'Ancestro'), (7, 'Divino'), (8, 'Inmortal');--> statement-breakpoint

insert into roles_juego (posicion, nombre) values
  (1, 'Carry'), (2, 'Mid'), (3, 'Offlane'), (4, 'Soporte'), (5, 'Soporte duro');--> statement-breakpoint

insert into tipos_ficha (codigo, nombre, descripcion, retirable, premio_extra) values
  ('normal', 'Ficha', 'Sirve para jugar y se puede retirar.', true, 0),
  ('no_retirable', 'Ficha no retirable', 'Sirve para jugar, pero no se puede retirar.', false, 0),
  ('caucaque', 'Caucaque', 'Paga una ficha adicional si ganas la sala.', false, 1);--> statement-breakpoint

-- 9 Bs por ficha retirada; racha a las 3 victorias. Mínimo y doble aprobación son valores de partida.
insert into configuracion (valor_retiro_centavos, retiro_minimo_fichas, fichas_doble_aprobacion, victorias_racha)
values (900, 1, 20, 3);--> statement-breakpoint

-- La promo empieza desactivada hasta definir su límite por persona.
with nuevos as (
  insert into paquetes_recarga (nombre, precio_centavos, activo) values
    ('1 ficha', 1000, true),
    ('Promo 50 Bs', 5000, false)
  returning id, nombre
)
insert into paquete_fichas (paquete_id, tipo_ficha, cantidad)
select n.id, c.tipo, c.cantidad
from nuevos n
join (values ('1 ficha', 'normal', 1), ('Promo 50 Bs', 'normal', 5), ('Promo 50 Bs', 'caucaque', 1))
  as c (paquete, tipo, cantidad) on c.paquete = n.nombre;
