-- KM0 · Esquema a partir del modelo entidad-correspondencia
-- Convenciones: PK = clave primaria; FK = clave foránea; "obligatoria" = NOT NULL o regla equivalente.

-- Fecha y hora locales (España)
create or replace function public.km0_hoy() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Madrid')::date $$;
create or replace function public.km0_ahora() returns time
language sql stable set search_path = '' as $$ select date_trunc('minute', (now() at time zone 'Europe/Madrid'))::time $$;

-- ───────────── PERSONAS ─────────────
create table public.profesional (
  dni_profesional text primary key check (length(trim(dni_profesional)) between 5 and 20),
  user_id        uuid unique references auth.users(id) on delete set null,
  nombre         text not null check (length(trim(nombre)) > 0),
  especialidad   text not null check (especialidad in ('entrenador','psicologo','nutricionista')),
  email          text not null unique check (email = lower(trim(email))),
  telefono       text,
  creado_en      timestamptz not null default now()
);

-- supervisa: PROFESIONAL 1 — N ATLETA (obligatoria para ATLETA)
create table public.atleta (
  dni_atleta       text primary key check (length(trim(dni_atleta)) between 5 and 20),
  user_id          uuid unique references auth.users(id) on delete set null,
  dni_profesional  text not null references public.profesional(dni_profesional) on update cascade,
  nombre           text not null check (length(trim(nombre)) > 0),
  fecha_nacimiento date check (fecha_nacimiento > '1900-01-01'),
  sexo             text check (sexo in ('mujer','hombre','otro')),
  altura_cm        numeric(5,1) check (altura_cm between 50 and 260),
  peso_kg          numeric(5,1) check (peso_kg between 20 and 300),
  deporte          text,
  email            text unique check (email = lower(trim(email))),
  telefono         text,
  creado_en        timestamptz not null default now()
);
create index on public.atleta(dni_profesional);

-- responde (ATLETA 1 — N CRIBADO, obligatoria) y revisa (PROFESIONAL 1 — N CRIBADO, obligatoria)
create table public.cribado (
  clave_cribado       bigint generated always as identity primary key,
  dni_atleta          text not null references public.atleta(dni_atleta) on update cascade on delete cascade,
  dni_profesional     text not null references public.profesional(dni_profesional) on update cascade,
  fecha_realizacion   date not null default public.km0_hoy(),
  nombre_cuestionario text not null check (length(trim(nombre_cuestionario)) > 0),
  resultado           text not null check (length(trim(resultado)) > 0),
  observaciones       text
);
create index on public.cribado(dni_atleta);
create index on public.cribado(dni_profesional);

-- ───────────── PLANIFICACIÓN ─────────────
create table public.carrera (
  nombre_carrera  text not null check (length(trim(nombre_carrera)) > 0),
  fecha_carrera   date not null,
  distancia_km    numeric(6,2) check (distancia_km > 0),
  lugar           text,
  tipo_carrera    text check (tipo_carrera in ('asfalto','trail','pista','cross','montaña','otro')),
  primary key (nombre_carrera, fecha_carrera)
);

-- sigue (ATLETA 1 — N PLAN, oblig. PLAN) · prescribe (PROFESIONAL 1 — N PLAN, oblig. PLAN) · prepara (PLAN N — 1 CARRERA, oblig. PLAN)
create table public.plan_preparacion (
  clave_plan           bigint generated always as identity primary key,
  dni_atleta           text not null references public.atleta(dni_atleta) on update cascade on delete cascade,
  dni_profesional      text not null references public.profesional(dni_profesional) on update cascade,
  fecha_inicio         date not null,
  fecha_fin            date not null,
  objetivo             text not null check (length(trim(objetivo)) > 0),
  descripcion_objetivo text,
  nombre_carrera       text not null,
  fecha_carrera        date not null,
  foreign key (nombre_carrera, fecha_carrera) references public.carrera(nombre_carrera, fecha_carrera) on update cascade,
  check (fecha_fin >= fecha_inicio),
  check (fecha_fin - fecha_inicio <= 400)
);
create index on public.plan_preparacion(dni_atleta);
create index on public.plan_preparacion(dni_profesional);
create index on public.plan_preparacion(nombre_carrera, fecha_carrera);

-- se divide en (PLAN 1 — N DÍA, obligatoria en ambos lados: los días se crean solos con el plan)
create table public.dia_plan (
  clave_plan    bigint not null references public.plan_preparacion(clave_plan) on delete cascade,
  fecha         date not null,
  dni_atleta    text not null,
  tipo_dia      text not null default 'por definir' check (tipo_dia in ('carga','descarga','descanso','competicion','por definir')),
  observaciones text,
  primary key (clave_plan, fecha)
);
create index on public.dia_plan(dni_atleta, fecha);

-- ───────────── ENTRENAMIENTO ─────────────
-- incluye (DÍA 1 — N SESIÓN, obligatoria para SESIÓN)
create table public.sesion (
  clave_sesion bigint generated always as identity primary key,
  clave_plan   bigint not null,
  fecha        date not null,
  dni_atleta   text not null,
  hora_inicio  time,
  hora_fin     time,
  tipo         text not null check (tipo in ('fuerza','resistencia')),
  completada   boolean not null default false,
  foreign key (clave_plan, fecha) references public.dia_plan(clave_plan, fecha) on delete cascade,
  check (hora_fin is null or hora_inicio is null or hora_fin > hora_inicio)
);
create index on public.sesion(clave_plan, fecha);
create index on public.sesion(dni_atleta, fecha);

-- abarca (SESIÓN 1 — N EJERCICIO DE FUERZA, obligatoria para EJERCICIO)
create table public.ejercicio_fuerza (
  id_ejercicio     bigint generated always as identity primary key,
  clave_sesion     bigint not null references public.sesion(clave_sesion) on delete cascade,
  dni_atleta       text not null,
  orden            smallint not null default 1,
  nombre_ejercicio text not null check (length(trim(nombre_ejercicio)) > 0),
  series           smallint not null check (series between 1 and 50),
  repeticiones     smallint not null check (repeticiones between 1 and 500),
  carga_kg         numeric(6,2) check (carga_kg >= 0),
  descanso_min     numeric(4,1) check (descanso_min >= 0),
  rir              smallint check (rir between 0 and 10)
);
create index on public.ejercicio_fuerza(clave_sesion);
create index on public.ejercicio_fuerza(dni_atleta);

-- comprende (SESIÓN 1 — N ENTRENAMIENTO DE RESISTENCIA, obligatoria para ENTRENAMIENTO)
create table public.entrenamiento_resistencia (
  id_resistencia bigint generated always as identity primary key,
  clave_sesion   bigint not null references public.sesion(clave_sesion) on delete cascade,
  dni_atleta     text not null,
  modalidad      text not null check (modalidad in ('carrera','bici','natacion','eliptica','remo','otro')),
  distancia_km   numeric(6,2) check (distancia_km > 0),
  zonas_fc       text
);
create index on public.entrenamiento_resistencia(clave_sesion);
create index on public.entrenamiento_resistencia(dni_atleta);

-- ───────────── NUTRICIÓN ─────────────
-- diseña (PROFESIONAL 1 — N PAUTA, oblig. PAUTA); una pauta diaria por día del plan
create table public.pauta_nutricional (
  clave_plan      bigint not null,
  fecha_pauta     date not null,
  dni_atleta      text not null,
  dni_profesional text not null references public.profesional(dni_profesional) on update cascade,
  kcal            integer not null check (kcal between 500 and 10000),
  proteinas_g     numeric(6,1) check (proteinas_g >= 0),
  carbohidratos_g numeric(6,1) check (carbohidratos_g >= 0),
  grasas_g        numeric(6,1) check (grasas_g >= 0),
  hidratacion_l   numeric(4,1) check (hidratacion_l between 0 and 15),
  suplementacion  text,
  observaciones   text,
  primary key (clave_plan, fecha_pauta),
  foreign key (clave_plan, fecha_pauta) references public.dia_plan(clave_plan, fecha) on delete cascade
);
create index on public.pauta_nutricional(dni_profesional);
create index on public.pauta_nutricional(dni_atleta, fecha_pauta);

-- rige (PLAN 1 — N REGISTRO, oblig.) · se anota (DÍA 1 — N REGISTRO, oblig.) · se archiva en (REGISTRO N — 1 PAUTA del mismo día)
create table public.registro_nutricional (
  dni_atleta      text not null,
  fecha_registro  date not null,
  hora_registro   time not null,
  clave_plan      bigint not null,
  kcal            integer not null check (kcal between 0 and 10000),
  descripcion     text,
  primary key (dni_atleta, fecha_registro, hora_registro),
  foreign key (clave_plan, fecha_registro) references public.dia_plan(clave_plan, fecha) on delete cascade
);
create index on public.registro_nutricional(clave_plan, fecha_registro);

-- ───────────── SEGUIMIENTO ─────────────
-- tiene (DÍA 1 — 1 CHECK-IN, oblig. CHECK-IN): un check-in por día
create table public.checkin (
  clave_plan      bigint not null,
  fecha_checkin   date not null,
  hora_checkin    time not null,
  dni_atleta      text not null,
  horas_sueno     numeric(3,1) not null check (horas_sueno between 0 and 24),
  dolor_muscular  smallint not null check (dolor_muscular between 0 and 10),
  estado_animo    smallint not null check (estado_animo between 1 and 5),
  fc_reposo       smallint check (fc_reposo between 25 and 220),
  comentarios     text,
  primary key (clave_plan, fecha_checkin, hora_checkin),
  unique (clave_plan, fecha_checkin),
  foreign key (clave_plan, fecha_checkin) references public.dia_plan(clave_plan, fecha) on delete cascade
);
create index on public.checkin(dni_atleta, fecha_checkin);

-- genera (CHECK-IN 1 — N ALERTA, oblig. ALERTA)
create table public.alerta (
  clave_alerta    bigint generated always as identity primary key,
  dni_atleta      text not null,
  clave_plan      bigint not null,
  fecha_checkin   date not null,
  hora_checkin    time not null,
  fecha_alerta    date not null default public.km0_hoy(),
  hora_alerta     time not null default public.km0_ahora(),
  tipo_alerta     text not null check (tipo_alerta in ('sueño','dolor','ánimo','frecuencia cardiaca')),
  nivel_gravedad  text not null check (nivel_gravedad in ('baja','media','alta')),
  descripcion     text not null,
  estado          text not null default 'pendiente' check (estado in ('pendiente','atendida')),
  foreign key (clave_plan, fecha_checkin, hora_checkin) references public.checkin(clave_plan, fecha_checkin, hora_checkin) on delete cascade on update cascade
);
create index on public.alerta(dni_atleta, estado);
create index on public.alerta(clave_plan, fecha_checkin, hora_checkin);

create table public.apoyo (
  clave_apoyo     bigint generated always as identity primary key,
  dni_profesional text not null references public.profesional(dni_profesional) on update cascade,
  tipo_apoyo      text not null check (tipo_apoyo in ('entrenamiento','psicologico','nutricional','medico','otro')),
  descripcion     text not null check (length(trim(descripcion)) > 0)
);
create index on public.apoyo(dni_profesional);

-- activa (ALERTA N — M APOYO, oblig. APOYO: un apoyo solo se crea desde una alerta)
create table public.activa (
  clave_alerta bigint not null references public.alerta(clave_alerta) on delete cascade,
  clave_apoyo  bigint not null references public.apoyo(clave_apoyo) on delete cascade,
  fecha        date not null default public.km0_hoy(),
  primary key (clave_alerta, clave_apoyo)
);
create index on public.activa(clave_apoyo);
