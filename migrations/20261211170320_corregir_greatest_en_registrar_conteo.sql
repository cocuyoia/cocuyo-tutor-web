-- corregir greatest en registrar_conteo
--
-- GREATEST es una expresión de SQL, no una función de pg_catalog: se escribe
-- sin calificar. Los permisos de ejecución se conservan con create or replace.
create or replace function public.registrar_conteo(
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
    set turnos = greatest(c.turnos, excluded.turnos),
        lecciones = greatest(c.lecciones, excluded.lecciones);
  return true;
end;
$$;
