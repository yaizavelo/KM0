-- KM0 · Encuestas dentro de la app
-- ENCUESTA (plantilla) 1 — N PREGUNTA · CRIBADO N — 1 ENCUESTA · CRIBADO 1 — N RESPUESTA
-- Una ALERTA puede venir de un CHECK-IN o de un CRIBADO.

create table public.encuesta (
  id_encuesta     bigint generated always as identity primary key,
  nombre          text not null check (length(trim(nombre)) > 0),
  descripcion     text,
  tipo            text not null default 'otro' check (tipo in ('tca','bienestar','otro')),
  alerta_si       text not null default 'mayor_igual' check (alerta_si in ('mayor_igual','menor_igual')),
  umbral_alerta   numeric,
  activa          boolean not null default true,
  dni_profesional text references public.profesional(dni_profesional) on update cascade on delete set null,
  creada_en       timestamptz not null default now()
);
create index on public.encuesta(dni_profesional);

create table public.encuesta_pregunta (
  id_pregunta    bigint generated always as identity primary key,
  id_encuesta    bigint not null references public.encuesta(id_encuesta) on delete cascade,
  orden          smallint not null default 1,
  texto          text not null check (length(trim(texto)) > 0),
  tipo_respuesta text not null default 'escala' check (tipo_respuesta in ('escala','si_no','texto')),
  escala_min     smallint not null default 0,
  escala_max     smallint not null default 3,
  etiqueta_min   text,
  etiqueta_max   text,
  invertida      boolean not null default false,
  check (escala_max > escala_min)
);
create index on public.encuesta_pregunta(id_encuesta, orden);

-- El cribado pasa a tener estado: pendiente (asignado) → completado (respondido) → revisado (reflexión del profesional)
alter table public.cribado
  add column id_encuesta      bigint references public.encuesta(id_encuesta) on delete set null,
  add column estado           text not null default 'revisado' check (estado in ('pendiente','completado','revisado')),
  add column fecha_asignacion date,
  add column fecha_limite     date,
  add column completado_en    timestamptz,
  add column puntuacion       numeric;
alter table public.cribado alter column resultado drop not null;
alter table public.cribado alter column fecha_realizacion drop not null;
alter table public.cribado alter column fecha_realizacion drop default;
alter table public.cribado drop constraint cribado_resultado_check;
alter table public.cribado add constraint cribado_resultado_check check (resultado is null or length(trim(resultado)) > 0);
alter table public.cribado add constraint cribado_revisado_con_resultado check (estado <> 'revisado' or resultado is not null);
create index on public.cribado(id_encuesta);
create index on public.cribado(dni_atleta, estado);

create table public.cribado_respuesta (
  clave_cribado bigint not null references public.cribado(clave_cribado) on delete cascade,
  id_pregunta   bigint not null references public.encuesta_pregunta(id_pregunta) on delete cascade,
  valor_num     numeric,
  valor_texto   text,
  primary key (clave_cribado, id_pregunta)
);
create index on public.cribado_respuesta(id_pregunta);

-- Alertas: de un check-in o de un cribado
alter table public.alerta alter column clave_plan drop not null;
alter table public.alerta alter column fecha_checkin drop not null;
alter table public.alerta alter column hora_checkin drop not null;
alter table public.alerta add column clave_cribado bigint references public.cribado(clave_cribado) on delete cascade;
alter table public.alerta add constraint alerta_origen check (
  (clave_plan is not null and fecha_checkin is not null and hora_checkin is not null) or clave_cribado is not null);
alter table public.alerta drop constraint alerta_tipo_alerta_check;
alter table public.alerta add constraint alerta_tipo_alerta_check check (tipo_alerta in ('sueño','dolor','ánimo','frecuencia cardiaca','cribado'));
create index on public.alerta(clave_cribado);

-- ───────────── Seguridad ─────────────
alter table public.encuesta          enable row level security;
alter table public.encuesta_pregunta enable row level security;
alter table public.cribado_respuesta enable row level security;
revoke all on public.encuesta, public.encuesta_pregunta, public.cribado_respuesta from anon;

create policy "ver encuestas" on public.encuesta for select to authenticated using ((select public.es_profesional()));
create policy "alta encuesta" on public.encuesta for insert to authenticated with check ((select public.es_profesional()));
create policy "editar encuesta" on public.encuesta for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar encuesta" on public.encuesta for delete to authenticated using ((select public.es_profesional()));
create policy "preguntas profesionales" on public.encuesta_pregunta for all to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "respuestas profesionales" on public.cribado_respuesta for all to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));

-- El atleta no ve las alertas que salen de encuestas (información sensible)
drop policy "ver alertas" on public.alerta;
create policy "ver alertas" on public.alerta for select to authenticated using (
  (select public.es_profesional()) or (dni_atleta = (select public.mi_dni_atleta()) and clave_cribado is null));

-- ───────────── Funciones para el atleta ─────────────
-- Sus encuestas pendientes, con las preguntas (sin umbrales ni resultados)
create or replace function public.mis_encuestas_pendientes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'clave_cribado', c.clave_cribado, 'nombre', e.nombre, 'descripcion', e.descripcion,
    'fecha_asignacion', c.fecha_asignacion, 'fecha_limite', c.fecha_limite,
    'preguntas', (select coalesce(jsonb_agg(jsonb_build_object(
        'id_pregunta', p.id_pregunta, 'texto', p.texto, 'tipo_respuesta', p.tipo_respuesta,
        'escala_min', p.escala_min, 'escala_max', p.escala_max, 'etiqueta_min', p.etiqueta_min, 'etiqueta_max', p.etiqueta_max)
        order by p.orden, p.id_pregunta), '[]'::jsonb)
      from public.encuesta_pregunta p where p.id_encuesta = e.id_encuesta)
  ) order by c.fecha_asignacion, c.clave_cribado), '[]'::jsonb)
  from public.cribado c join public.encuesta e on e.id_encuesta = c.id_encuesta
  where c.estado = 'pendiente' and c.dni_atleta = public.mi_dni_atleta()
$$;

-- Guardar las respuestas, puntuar y, si pasa del umbral, generar la alerta
create or replace function public.responder_encuesta(p_clave_cribado bigint, p_respuestas jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.cribado%rowtype;
  e public.encuesta%rowtype;
  p record;
  v text;
  n numeric;
  total numeric := 0;
  hay_puntos boolean := false;
begin
  select * into c from public.cribado where clave_cribado = p_clave_cribado for update;
  if not found or c.dni_atleta is distinct from public.mi_dni_atleta() then raise exception 'Esta encuesta no es tuya'; end if;
  if c.estado <> 'pendiente' then raise exception 'Esta encuesta ya está respondida'; end if;
  select * into e from public.encuesta where id_encuesta = c.id_encuesta;
  if not found then raise exception 'La encuesta ya no existe'; end if;

  for p in select * from public.encuesta_pregunta where id_encuesta = e.id_encuesta order by orden, id_pregunta loop
    v := p_respuestas ->> p.id_pregunta::text;
    if p.tipo_respuesta = 'texto' then
      insert into public.cribado_respuesta (clave_cribado, id_pregunta, valor_texto) values (c.clave_cribado, p.id_pregunta, nullif(trim(coalesce(v, '')), ''));
    else
      if v is null or v !~ '^-?\d+(\.\d+)?$' then raise exception 'Falta responder: %', p.texto; end if;
      n := v::numeric;
      if p.tipo_respuesta = 'si_no' and n not in (0, 1) then raise exception 'Respuesta no válida'; end if;
      if p.tipo_respuesta = 'escala' and (n < p.escala_min or n > p.escala_max) then raise exception 'Respuesta fuera de escala'; end if;
      insert into public.cribado_respuesta (clave_cribado, id_pregunta, valor_num) values (c.clave_cribado, p.id_pregunta, n);
      total := total + case when p.invertida then (case when p.tipo_respuesta = 'si_no' then 1 - n else p.escala_max + p.escala_min - n end) else n end;
      hay_puntos := true;
    end if;
  end loop;

  update public.cribado
     set estado = 'completado', completado_en = now(), fecha_realizacion = public.km0_hoy(),
         puntuacion = case when hay_puntos then total end
   where clave_cribado = c.clave_cribado;

  if hay_puntos and e.umbral_alerta is not null and
     ((e.alerta_si = 'mayor_igual' and total >= e.umbral_alerta) or (e.alerta_si = 'menor_igual' and total <= e.umbral_alerta)) then
    insert into public.alerta (dni_atleta, clave_cribado, tipo_alerta, nivel_gravedad, descripcion)
    values (c.dni_atleta, c.clave_cribado, 'cribado', 'media',
            'Encuesta «' || e.nombre || '»: ' || total || ' puntos (umbral ' || e.umbral_alerta || '). Revisar respuestas.');
  end if;
end $$;

-- Alerta manual desde la revisión del profesional
create or replace function public.crear_alerta_cribado(p_clave_cribado bigint, p_gravedad text, p_descripcion text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare nueva bigint; atl text;
begin
  if not public.es_profesional() then raise exception 'Solo un profesional puede crear alertas'; end if;
  select dni_atleta into atl from public.cribado where clave_cribado = p_clave_cribado;
  if atl is null then raise exception 'El cribado no existe'; end if;
  insert into public.alerta (dni_atleta, clave_cribado, tipo_alerta, nivel_gravedad, descripcion)
  values (atl, p_clave_cribado, 'cribado', p_gravedad, p_descripcion) returning clave_alerta into nueva;
  return nueva;
end $$;

revoke execute on function public.mis_encuestas_pendientes(), public.responder_encuesta(bigint, jsonb), public.crear_alerta_cribado(bigint, text, text) from public, anon;
grant execute on function public.mis_encuestas_pendientes(), public.responder_encuesta(bigint, jsonb), public.crear_alerta_cribado(bigint, text, text) to authenticated;

-- ───────────── Plantillas iniciales (orientativas, redactadas para KM0) ─────────────
with e as (
  insert into public.encuesta (nombre, descripcion, tipo, alerta_si, umbral_alerta)
  values ('Bienestar semanal', 'Cómo se ha sentido el atleta durante la última semana. A más puntos, mejor bienestar.', 'bienestar', 'menor_igual', 14)
  returning id_encuesta)
insert into public.encuesta_pregunta (id_encuesta, orden, texto, tipo_respuesta, escala_min, escala_max, etiqueta_min, etiqueta_max, invertida)
select e.id_encuesta, x.orden, x.texto, x.tipo, x.mn, x.mx, x.emin, x.emax, x.inv from e, (values
  (1, 'Esta semana, ¿cuánta energía has tenido en tu día a día?', 'escala', 1, 5, 'Muy poca', 'Mucha', false),
  (2, '¿Cómo has dormido en general?', 'escala', 1, 5, 'Muy mal', 'Muy bien', false),
  (3, '¿Cuánto estrés has sentido (estudios, trabajo, casa…)?', 'escala', 1, 5, 'Nada', 'Muchísimo', true),
  (4, '¿Qué ganas has tenido de entrenar?', 'escala', 1, 5, 'Ninguna', 'Muchas', false),
  (5, '¿Has tenido molestias o dolores que te preocupen?', 'escala', 1, 5, 'Ninguna', 'Muchas', true),
  (6, '¿Algo más que quieras contarle a tu equipo?', 'texto', 0, 1, null, null, false)
) as x(orden, texto, tipo, mn, mx, emin, emax, inv);

with e as (
  insert into public.encuesta (nombre, descripcion, tipo, alerta_si, umbral_alerta)
  values ('Relación con la comida y el entrenamiento', 'Cuestionario orientativo redactado para KM0. No es un test validado ni sirve para diagnosticar: ayuda a la psicóloga a decidir si conviene hablar con el atleta o usar un instrumento validado. A más puntos, más señales a revisar.', 'tca', 'mayor_igual', 10)
  returning id_encuesta)
insert into public.encuesta_pregunta (id_encuesta, orden, texto, tipo_respuesta, escala_min, escala_max, etiqueta_min, etiqueta_max, invertida)
select e.id_encuesta, x.orden, x.texto, 'escala', 0, 3, 'Nunca', 'Casi siempre', false from e, (values
  (1, 'Después de comer me preocupa haber comido demasiado.'),
  (2, 'Me salto comidas para compensar lo que he comido antes.'),
  (3, 'Siento culpa cuando como algo que no tenía previsto.'),
  (4, 'Entreno más de lo planificado para "quemar" lo que he comido.'),
  (5, 'Pienso en la comida o en mi peso buena parte del día.'),
  (6, 'Evito comer delante de otras personas.'),
  (7, 'Siento que pierdo el control cuando como.'),
  (8, 'Mi peso o mi cuerpo influyen mucho en cómo me siento conmigo.')
) as x(orden, texto);
