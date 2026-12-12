-- nombre del aula
--
-- El profesor distingue sus aulas por nombre (por ejemplo «Salón 3»).
-- El alumno no lo ve: tema_de_aula no lo devuelve.
-- Sin valor por defecto: con filas existentes la migración falla y obliga a decidir.

alter table public.aula
  add column nombre text not null
  check (char_length(nombre) between 1 and 60 and nombre = btrim(nombre));

grant insert (nombre), update (nombre) on public.aula to authenticated;
