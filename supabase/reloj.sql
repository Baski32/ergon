-- ==========================================================================
-- ERGON — supabase/reloj.sql (Fase 5, parte 4)
-- Lo que necesita la función «reloj» (el Suunto, a través de Intervals.icu)
-- en la base de datos. Se pega entero en Supabase → SQL Editor → New query
-- → Run. Se puede ejecutar más de una vez: lo que ya existe no se repite.
--
-- ÍNDICE
--  1. El reloj unido
--  2. La función escribe en «datos»
--  3. Cada 2 horas, traer los datos del reloj
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. EL RELOJ UNIDO
-- Una sola fila (id 1): a qué usuario de Ergon está unido el reloj, cuándo
-- se unió, cuándo trajo datos por última vez, el último fallo y «escritos»
-- (lo que la función apuntó en el registro y qué entreno hizo de cada
-- actividad, para no pisar lo que cambies tú ni devolver lo que borres).
-- Sin políticas: la app no la ve; solo la función (con su clave secreta).
-- --------------------------------------------------------------------------

create table if not exists public.reloj (
  id int primary key default 1 check (id = 1),
  usuario uuid not null references auth.users on delete cascade,
  unido timestamptz not null default now(),
  ultima timestamptz,
  error text,
  escritos jsonb not null default '{}'::jsonb
);

alter table public.reloj enable row level security;
revoke all on public.reloj from anon, authenticated;
grant select, insert, update, delete on public.reloj to service_role;

-- --------------------------------------------------------------------------
-- 2. LA FUNCIÓN ESCRIBE EN «DATOS»
-- Para guardar las noches, los entrenos y los pasos, igual que la app (ya
-- lo daba salud.sql; aquí por si acaso).
-- --------------------------------------------------------------------------

grant select, insert, update on public.datos to service_role;

-- --------------------------------------------------------------------------
-- 3. CADA 2 HORAS, TRAER LOS DATOS DEL RELOJ
-- '23 */2 * * *' significa «a y 23 de cada dos horas» (minuto, hora, día,
-- mes, día de la semana). Intervals.icu recoge los datos de Suunto unas
-- tres veces al día, así que no hace falta más. Va con la clave publicable,
-- la misma de script.js (no es secreta). Si ya existe una tarea con este
-- nombre, se sustituye.
-- --------------------------------------------------------------------------

select cron.schedule(
  'ergon-reloj',
  '23 */2 * * *',
  $$
  select net.http_post(
    url := 'https://drommbeoqtffrhrtlywo.supabase.co/functions/v1/reloj',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_aR0M4Xp1c_UQzO1jJ274PQ_TdUQUjMa'
    ),
    body := '{"accion": "cron"}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
