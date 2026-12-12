-- tope de dispositivos por aula y dia
--
-- Un aula acepta conteos de hasta 60 dispositivos distintos por día. Un
-- dispositivo ya registrado ese día sigue enviando. El tope limita las filas
-- que crea quien conoce el código del aula.
--
-- La función devuelve el resultado como texto:
--   'registrado' | 'aula_no_existe' | 'tope_dispositivos'
-- El cambio de tipo de retorno exige borrar y crear la función de nuevo.
drop function public.registrar_conteo(text, uuid, date, text, integer, integer);

create function public.registrar_conteo(
  p_codigo text,
  p_dispositivo uuid,
  p_dia date,
  p_motor text,
  p_turnos integer,
  p_lecciones integer
) returns text
  language plpgsql volatile set search_path = ''
as $$
declare
  v_aula uuid;
  v_tope constant integer := 60;
begin
  select a.id into v_aula from public.aula a where a.codigo = p_codigo;
  if v_aula is null then
    return 'aula_no_existe';
  end if;

  -- Serializa los envíos de un aula y un día: sin el lock, dos dispositivos
  -- nuevos en paralelo pasan los dos el conteo y el aula queda con 61.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_aula::text || p_dia::text, 0)
  );

  if not exists (
    select 1 from public.conteo c
    where c.aula_id = v_aula and c.dia = p_dia and c.dispositivo_id_aleatorio = p_dispositivo
  ) and (
    select count(distinct c.dispositivo_id_aleatorio) from public.conteo c
    where c.aula_id = v_aula and c.dia = p_dia
  ) >= v_tope then
    return 'tope_dispositivos';
  end if;

  insert into public.conteo as c
    (aula_id, dispositivo_id_aleatorio, dia, motor, turnos, lecciones)
  values (v_aula, p_dispositivo, p_dia, p_motor, p_turnos, p_lecciones)
  on conflict (aula_id, dispositivo_id_aleatorio, dia, motor) do update
    set turnos = greatest(c.turnos, excluded.turnos),
        lecciones = greatest(c.lecciones, excluded.lecciones);
  return 'registrado';
end;
$$;

revoke execute on function public.registrar_conteo(text, uuid, date, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.registrar_conteo(text, uuid, date, text, integer, integer)
  to service_role;
