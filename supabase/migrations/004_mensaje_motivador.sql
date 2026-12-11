-- KM0 · Mensaje motivador del profesional para cada atleta (frase + foto opcional)
create table public.mensaje_motivador (
  dni_atleta      text primary key references public.atleta(dni_atleta) on update cascade on delete cascade,
  texto           text not null check (length(trim(texto)) between 1 and 400),
  autor           text,
  foto_path       text,
  dni_profesional text references public.profesional(dni_profesional) on update cascade on delete set null,
  actualizado_en  timestamptz not null default now()
);
create index on public.mensaje_motivador(dni_profesional);
alter table public.mensaje_motivador enable row level security;
revoke all on public.mensaje_motivador from anon;
create policy "ver mensaje" on public.mensaje_motivador for select to authenticated using ((select public.es_profesional()) or dni_atleta = (select public.mi_dni_atleta()));
create policy "alta mensaje" on public.mensaje_motivador for insert to authenticated with check ((select public.es_profesional()));
create policy "editar mensaje" on public.mensaje_motivador for update to authenticated using ((select public.es_profesional())) with check ((select public.es_profesional()));
create policy "borrar mensaje" on public.mensaje_motivador for delete to authenticated using ((select public.es_profesional()));

-- Fotos: carpeta privada por atleta (motivacion/<DNI>/foto.jpg)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('motivacion', 'motivacion', false, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;
create policy "motivacion profesionales" on storage.objects for all to authenticated
  using (bucket_id = 'motivacion' and (select public.es_profesional()))
  with check (bucket_id = 'motivacion' and (select public.es_profesional()));
create policy "motivacion atleta ve la suya" on storage.objects for select to authenticated
  using (bucket_id = 'motivacion' and (storage.foldername(name))[1] = (select public.mi_dni_atleta()));
