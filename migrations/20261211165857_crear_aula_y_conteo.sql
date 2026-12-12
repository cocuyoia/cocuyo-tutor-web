-- crear aula y conteo
--
-- El profesor (cuenta de Better Auth) es dueño de sus aulas y lee solo sus
-- conteos. El alumno no tiene cuenta ni acceso a la Data API: el servidor de
-- la web valida cada conteo y lo escribe como service_role con
-- public.registrar_conteo. La base no guarda texto de conversaciones: un
-- conteo son números, un día, un motor y un identificador aleatorio del
-- dispositivo.

create schema if not exists private;

-- Código de aula: 6 caracteres sin los que se confunden al dictarlos
-- (0/O, 1/I/L).
create function private.codigo_aula() returns text
  language plpgsql volatile set search_path = ''
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  azar bytea := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
  codigo text := '';
begin
  for i in 0..5 loop
    codigo := codigo || pg_catalog.substr(alfabeto, (pg_catalog.get_byte(azar, i) % 31) + 1, 1);
  end loop;
  return codigo;
end;
$$;

create function private.tocar_updated_at() returns trigger
  language plpgsql set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

grant usage on schema private to authenticated;
revoke execute on function private.codigo_aula() from public;
grant execute on function private.codigo_aula() to authenticated;

create table public.aula (
  id          uuid primary key default gen_random_uuid(),
  codigo      text not null unique default private.codigo_aula()
                check (codigo ~ '^[A-HJKMNP-Z2-9]{6}$'),
  profesor_id text not null default auth.uid()
                references auth."user"(id) on delete cascade,
  tema_activo text check (tema_activo is null or char_length(tema_activo) between 1 and 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index aula_profesor_idx on public.aula (profesor_id);

create trigger aula_updated_at before update on public.aula
  for each row execute function private.tocar_updated_at();

alter table public.aula enable row level security;

create policy "aula_select_propia" on public.aula for select
  to authenticated using ((select auth.uid()) = profesor_id);
create policy "aula_insert_propia" on public.aula for insert
  to authenticated with check ((select auth.uid()) = profesor_id);
create policy "aula_update_propia" on public.aula for update
  to authenticated using ((select auth.uid()) = profesor_id)
  with check ((select auth.uid()) = profesor_id);
create policy "aula_delete_propia" on public.aula for delete
  to authenticated using ((select auth.uid()) = profesor_id);

-- El id, el código y el dueño los pone la base: el profesor solo escribe el tema.
grant select, delete on public.aula to authenticated;
grant insert (tema_activo), update (tema_activo) on public.aula to authenticated;

create table public.conteo (
  id                       bigint generated always as identity primary key,
  aula_id                  uuid not null references public.aula(id) on delete cascade,
  dispositivo_id_aleatorio uuid not null,
  dia                      date not null,
  motor                    text not null check (motor in ('local', 'nube')),
  turnos                   integer not null check (turnos between 0 and 10000),
  lecciones                integer not null check (lecciones between 0 and 1000),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  unique (aula_id, dispositivo_id_aleatorio, dia, motor)
);

create trigger conteo_updated_at before update on public.conteo
  for each row execute function private.tocar_updated_at();

alter table public.conteo enable row level security;

create policy "conteo_select_de_aula_propia" on public.conteo for select
  to authenticated using (
    exists (
      select 1 from public.aula a
      where a.id = aula_id and a.profesor_id = (select auth.uid())
    )
  );

-- El profesor solo lee. Nadie con la publishable key escribe conteos.
grant select on public.conteo to authenticated;

-- Un conteo trae los totales acumulados del día de un dispositivo y un motor.
-- Repetir el envío no suma de nuevo: se guarda el mayor valor visto.
-- Devuelve false cuando el código no corresponde a ningún aula.
create function public.registrar_conteo(
  p_codigo text,
  p_dispositivo uuid,
  p_dia date,
  p_motor text,
  p_turnos integer,
  p_lecciones integer
) returns boolean
  language plpgsql volatile set search_path = ''
as $$
declare
  v_aula uuid;
begin
  select a.id into v_aula from public.aula a where a.codigo = p_codigo;
  if v_aula is null then
    return false;
  end if;

  insert into public.conteo as c
    (aula_id, dispositivo_id_aleatorio, dia, motor, turnos, lecciones)
  values (v_aula, p_dispositivo, p_dia, p_motor, p_turnos, p_lecciones)
  on conflict (aula_id, dispositivo_id_aleatorio, dia, motor) do update
    set turnos = pg_catalog.greatest(c.turnos, excluded.turnos),
        lecciones = pg_catalog.greatest(c.lecciones, excluded.lecciones);
  return true;
end;
$$;

-- El tema activo de un aula, para el dispositivo del alumno.
-- Cero filas cuando el código no corresponde a ningún aula.
create function public.tema_de_aula(p_codigo text)
  returns table (tema_activo text)
  language sql stable set search_path = ''
as $$
  select a.tema_activo from public.aula a where a.codigo = p_codigo
$$;

revoke execute on function public.registrar_conteo(text, uuid, date, text, integer, integer) from public, anon, authenticated;
revoke execute on function public.tema_de_aula(text) from public, anon, authenticated;
grant execute on function public.registrar_conteo(text, uuid, date, text, integer, integer) to service_role;
grant execute on function public.tema_de_aula(text) to service_role;
