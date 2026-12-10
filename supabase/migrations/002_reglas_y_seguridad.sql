-- KM0 · Reglas automáticas, cuentas y seguridad por filas (RLS)

-- ───────────── Normalizar emails ─────────────
create or replace function public.km0_normalizar_email() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.email is not null then new.email := nullif(lower(trim(new.email)), ''); end if;
  return new;
end $$;
create trigger normalizar_email before insert or update of email on public.profesional for each row execute function public.km0_normalizar_email();
create trigger normalizar_email before insert or update of email on public.atleta      for each row execute function public.km0_normalizar_email();

-- ───────────── Rellenar el DNI del atleta desde el plan / la sesión ─────────────
create or replace function public.km0_dni_desde_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select p.dni_atleta into new.dni_atleta from public.plan_preparacion p where p.clave_plan = new.clave_plan;
  if new.dni_atleta is null then raise exception 'El plan % no existe', new.clave_plan; end if;
  return new;
end $$;
create trigger dni_atleta before insert or update of clave_plan on public.dia_plan             for each row execute function public.km0_dni_desde_plan();
create trigger dni_atleta before insert or update of clave_plan on public.sesion               for each row execute function public.km0_dni_desde_plan();
create trigger dni_atleta before insert or update of clave_plan on public.pauta_nutricional    for each row execute function public.km0_dni_desde_plan();
create trigger dni_atleta before insert or update of clave_plan on public.registro_nutricional for each row execute function public.km0_dni_desde_plan();
create trigger dni_atleta before insert or update of clave_plan on public.checkin              for each row execute function public.km0_dni_desde_plan();

create or replace function public.km0_dni_desde_sesion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select s.dni_atleta into new.dni_atleta from public.sesion s where s.clave_sesion = new.clave_sesion;
  if new.dni_atleta is null then raise exception 'La sesión % no existe', new.clave_sesion; end if;
  return new;
end $$;
create trigger dni_atleta before insert or update of clave_sesion on public.ejercicio_fuerza          for each row execute function public.km0_dni_desde_sesion();
create trigger dni_atleta before insert or update of clave_sesion on public.entrenamiento_resistencia for each row execute function public.km0_dni_desde_sesion();

-- El atleta de un plan no se cambia (sus días, sesiones y registros dependen de él)
create or replace function public.km0_plan_fijo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.dni_atleta is distinct from old.dni_atleta then
    raise exception 'No se puede cambiar el atleta de un plan. Crea un plan nuevo.';
  end if;
  return new;
end $$;
create trigger plan_fijo before update on public.plan_preparacion for each row execute function public.km0_plan_fijo();

-- ───────────── se divide en: crear los días del plan automáticamente ─────────────
create or replace function public.km0_generar_dias() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.dia_plan (clave_plan, fecha, dni_atleta)
  select new.clave_plan, d::date, new.dni_atleta
  from generate_series(new.fecha_inicio, new.fecha_fin, interval '1 day') d
  on conflict do nothing;
  delete from public.dia_plan
   where clave_plan = new.clave_plan and (fecha < new.fecha_inicio or fecha > new.fecha_fin);
  return null;
end $$;
create trigger generar_dias after insert or update of fecha_inicio, fecha_fin on public.plan_preparacion
  for each row execute function public.km0_generar_dias();

-- ───────────── genera: alertas automáticas a partir del check-in ─────────────
create or replace function public.km0_generar_alertas() returns trigger
language plpgsql security definer set search_path = '' as $$
declare media_fc numeric;
begin
  -- Al editar un check-in se recalculan sus alertas aún no atendidas
  delete from public.alerta a
   where a.clave_plan = new.clave_plan and a.fecha_checkin = new.fecha_checkin and a.hora_checkin = new.hora_checkin
     and a.estado = 'pendiente'
     and not exists (select 1 from public.activa v where v.clave_alerta = a.clave_alerta);

  if new.horas_sueno < 6 then
    insert into public.alerta (dni_atleta, clave_plan, fecha_checkin, hora_checkin, tipo_alerta, nivel_gravedad, descripcion)
    values (new.dni_atleta, new.clave_plan, new.fecha_checkin, new.hora_checkin, 'sueño',
            case when new.horas_sueno < 4 then 'alta' else 'media' end,
            'Ha dormido ' || new.horas_sueno || ' h (menos de 6 h).');
  end if;
  if new.dolor_muscular >= 7 then
    insert into public.alerta (dni_atleta, clave_plan, fecha_checkin, hora_checkin, tipo_alerta, nivel_gravedad, descripcion)
    values (new.dni_atleta, new.clave_plan, new.fecha_checkin, new.hora_checkin, 'dolor',
            case when new.dolor_muscular >= 9 then 'alta' else 'media' end,
            'Dolor muscular de ' || new.dolor_muscular || '/10.');
  end if;
  if new.estado_animo <= 2 then
    insert into public.alerta (dni_atleta, clave_plan, fecha_checkin, hora_checkin, tipo_alerta, nivel_gravedad, descripcion)
    values (new.dni_atleta, new.clave_plan, new.fecha_checkin, new.hora_checkin, 'ánimo',
            case when new.estado_animo = 1 then 'alta' else 'media' end,
            'Estado de ánimo ' || new.estado_animo || '/5.');
  end if;
  if new.fc_reposo is not null then
    select avg(c.fc_reposo) into media_fc
      from (select fc_reposo from public.checkin
             where dni_atleta = new.dni_atleta and fc_reposo is not null and fecha_checkin < new.fecha_checkin
             order by fecha_checkin desc limit 7) c;
    if media_fc is not null and new.fc_reposo >= media_fc * 1.10 then
      insert into public.alerta (dni_atleta, clave_plan, fecha_checkin, hora_checkin, tipo_alerta, nivel_gravedad, descripcion)
      values (new.dni_atleta, new.clave_plan, new.fecha_checkin, new.hora_checkin, 'frecuencia cardiaca',
              case when new.fc_reposo >= media_fc * 1.20 then 'alta' else 'baja' end,
              'FC en reposo de ' || new.fc_reposo || ' ppm, por encima de su media reciente (' || round(media_fc) || ' ppm).');
    end if;
  end if;
  return null;
end $$;
create trigger generar_alertas after insert or update on public.checkin
  for each row execute function public.km0_generar_alertas();

-- ───────────── Quién es quién ─────────────
create or replace function public.mi_dni_profesional() returns text
language sql stable security definer set search_path = '' as $$
  select dni_profesional from public.profesional where user_id = (select auth.uid()) $$;
create or replace function public.mi_dni_atleta() returns text
language sql stable security definer set search_path = '' as $$
  select dni_atleta from public.atleta where user_id = (select auth.uid()) $$;
create or replace function public.es_profesional() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profesional where user_id = (select auth.uid())) $$;

-- Vincula la cuenta recién creada con la ficha que dio de alta un profesional (mismo email)
create or replace function public.vincular_cuenta() returns text
language plpgsql security definer set search_path = '' as $$
declare correo text := lower((select auth.jwt()) ->> 'email');
begin
  if (select auth.uid()) is null then return 'anonimo'; end if;
  update public.profesional set user_id = (select auth.uid()) where email = correo and user_id is null;
  update public.atleta      set user_id = (select auth.uid()) where email = correo and user_id is null;
  if exists (select 1 from public.profesional where user_id = (select auth.uid())) then return 'profesional'; end if;
  if exists (select 1 from public.atleta where user_id = (select auth.uid())) then return 'atleta'; end if;
  if not exists (select 1 from public.profesional) then return 'primer_profesional'; end if;
  return 'sin_alta';
end $$;

-- Solo cuando KM0 está vacío: la primera persona se registra como profesional
create or replace function public.registrar_primer_profesional(p_dni text, p_nombre text, p_especialidad text, p_telefono text default null)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Inicia sesión primero'; end if;
  perform pg_advisory_xact_lock(4242);
  if exists (select 1 from public.profesional) then
    raise exception 'KM0 ya tiene profesionales. Pide a uno de ellos que te dé de alta.';
  end if;
  insert into public.profesional (dni_profesional, user_id, nombre, especialidad, email, telefono)
  values (upper(trim(p_dni)), (select auth.uid()), trim(p_nombre), p_especialidad, (select auth.jwt()) ->> 'email', nullif(trim(p_telefono), ''));
  return 'profesional';
end $$;

-- activa: crear un apoyo siempre a partir de una alerta (APOYO obligatoria) y marcarla atendida
create or replace function public.crear_apoyo(p_clave_alerta bigint, p_tipo text, p_descripcion text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare nuevo bigint;
begin
  if not public.es_profesional() then raise exception 'Solo un profesional puede crear apoyos'; end if;
  if not exists (select 1 from public.alerta where clave_alerta = p_clave_alerta) then raise exception 'La alerta no existe'; end if;
  insert into public.apoyo (dni_profesional, tipo_apoyo, descripcion)
  values (public.mi_dni_profesional(), p_tipo, p_descripcion) returning clave_apoyo into nuevo;
  insert into public.activa (clave_alerta, clave_apoyo) values (p_clave_alerta, nuevo);
  update public.alerta set estado = 'atendida' where clave_alerta = p_clave_alerta;
  return nuevo;
end $$;

-- El atleta solo puede marcar sus sesiones como hechas (no cambiar el resto)
create or replace function public.marcar_sesion(p_clave_sesion bigint, p_completada boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.sesion set completada = p_completada
   where clave_sesion = p_clave_sesion
     and (dni_atleta = public.mi_dni_atleta() or public.es_profesional());
  if not found then raise exception 'No puedes modificar esta sesión'; end if;
end $$;

revoke execute on function public.vincular_cuenta(), public.registrar_primer_profesional(text,text,text,text),
  public.crear_apoyo(bigint,text,text), public.marcar_sesion(bigint,boolean),
  public.mi_dni_profesional(), public.mi_dni_atleta(), public.es_profesional() from public, anon;
grant execute on function public.vincular_cuenta(), public.registrar_primer_profesional(text,text,text,text),
  public.crear_apoyo(bigint,text,text), public.marcar_sesion(bigint,boolean),
  public.mi_dni_profesional(), public.mi_dni_atleta(), public.es_profesional() to authenticated;
revoke execute on function public.km0_dni_desde_plan(), public.km0_dni_desde_sesion(), public.km0_generar_dias(),
  public.km0_generar_alertas(), public.km0_normalizar_email(), public.km0_plan_fijo() from public, anon, authenticated;

-- ───────────── Seguridad por filas ─────────────
alter table public.profesional               enable row level security;
alter table public.atleta                    enable row level security;
alter table public.cribado                   enable row level security;
alter table public.carrera                   enable row level security;
alter table public.plan_preparacion          enable row level security;
alter table public.dia_plan                  enable row level security;
alter table public.sesion                    enable row level security;
alter table public.ejercicio_fuerza          enable row level security;
alter table public.entrenamiento_resistencia enable row level security;
alter table public.pauta_nutricional         enable row level security;
alter table public.registro_nutricional      enable row level security;
alter table public.checkin                   enable row level security;
alter table public.alerta                    enable row level security;
alter table public.apoyo                     enable row level security;
alter table public.activa                    enable row level security;

revoke all on all tables in schema public from anon;

-- Profesionales: todo el equipo se ve; solo un profesional da de alta o edita
create policy "ver equipo" on public.profesional for select to authenticated using (true);
create policy "alta profesional" on public.profesional for insert to authenticated with check ((select public.es_profesional()));
create policy "editar profesional" on public.profesional for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar profesional" on public.profesional for delete to authenticated using ((select public.es_profesional()) and user_id is distinct from (select auth.uid()));

-- Atletas: el profesional gestiona; el atleta ve su ficha
create policy "ver atleta" on public.atleta for select to authenticated using ((select public.es_profesional()) or user_id = (select auth.uid()));
create policy "alta atleta" on public.atleta for insert to authenticated with check ((select public.es_profesional()));
create policy "editar atleta" on public.atleta for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar atleta" on public.atleta for delete to authenticated using ((select public.es_profesional()));

-- Cribados: datos sensibles, solo profesionales
create policy "cribados profesionales" on public.cribado for all to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));

-- Carreras: todos las ven; los profesionales las gestionan
create policy "ver carreras" on public.carrera for select to authenticated using (true);
create policy "alta carrera" on public.carrera for insert to authenticated with check ((select public.es_profesional()));
create policy "editar carrera" on public.carrera for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar carrera" on public.carrera for delete to authenticated using ((select public.es_profesional()));

-- Tablas que el atleta solo lee
do $$
declare t text;
begin
  foreach t in array array['plan_preparacion','dia_plan','sesion','ejercicio_fuerza','entrenamiento_resistencia','pauta_nutricional'] loop
    execute format('create policy "ver %1$s" on public.%1$I for select to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()))', t);
    execute format('create policy "alta %1$s" on public.%1$I for insert to authenticated with check ((select public.es_profesional()))', t);
    execute format('create policy "editar %1$s" on public.%1$I for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()))', t);
    execute format('create policy "borrar %1$s" on public.%1$I for delete to authenticated using ((select public.es_profesional()))', t);
  end loop;
  -- Tablas que el atleta rellena (check-in y registro de comidas)
  foreach t in array array['checkin','registro_nutricional'] loop
    execute format('create policy "ver %1$s" on public.%1$I for select to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()))', t);
    execute format('create policy "alta %1$s" on public.%1$I for insert to authenticated with check ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()))', t);
    execute format('create policy "editar %1$s" on public.%1$I for update to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta())) with check ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()))', t);
    execute format('create policy "borrar %1$s" on public.%1$I for delete to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()))', t);
  end loop;
end $$;

-- Alertas: se crean solas; el atleta ve las suyas; el profesional las gestiona
create policy "ver alertas" on public.alerta for select to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()));
create policy "editar alertas" on public.alerta for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar alertas" on public.alerta for delete to authenticated using ((select public.es_profesional()));

-- Apoyos y su relación con alertas
create policy "ver apoyos" on public.apoyo for select to authenticated using (
  (select public.es_profesional()) or exists (
    select 1 from public.activa v join public.alerta a on a.clave_alerta = v.clave_alerta
     where v.clave_apoyo = apoyo.clave_apoyo and a.dni_atleta = (select public.mi_dni_atleta())));
create policy "editar apoyos" on public.apoyo for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar apoyos" on public.apoyo for delete to authenticated using ((select public.es_profesional()));
create policy "ver activa" on public.activa for select to authenticated using (
  (select public.es_profesional()) or exists (select 1 from public.alerta a where a.clave_alerta = activa.clave_alerta and a.dni_atleta = (select public.mi_dni_atleta())));
create policy "alta activa" on public.activa for insert to authenticated with check ((select public.es_profesional()));
create policy "borrar activa" on public.activa for delete to authenticated using ((select public.es_profesional()));
