-- Parqués Familiar · operaciones atómicas (RPC)
-- Ejecutar después de 0001_schema.sql.

-- ---------------------------------------------------------------------------
-- start_game: crea la partida y sus participantes en una sola transacción.
-- p_players: [{"character_id": "<uuid>", "color": "azul"}, ...]
-- ---------------------------------------------------------------------------
create or replace function public.start_game(p_played_on date, p_players jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_game_id uuid;
  v_count integer;
  v_distinct_characters integer;
  v_distinct_colors integer;
  v_activated_ids uuid[];
begin
  if p_played_on is null then
    raise exception 'La fecha del juego es obligatoria.' using errcode = '22023';
  end if;

  if p_players is null or jsonb_typeof(p_players) <> 'array' then
    raise exception 'Los participantes de la partida no son válidos.' using errcode = '22023';
  end if;

  v_count := jsonb_array_length(p_players);

  if v_count < 2 or v_count > 8 then
    raise exception 'Una partida debe tener entre 2 y 8 personajes.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where jsonb_typeof(e) <> 'object'
      or not (e ? 'character_id')
      or not (e ? 'color')
      or nullif(btrim(e ->> 'character_id'), '') is null
      or nullif(btrim(e ->> 'color'), '') is null
  ) then
    raise exception 'Los participantes de la partida no son válidos.' using errcode = '22023';
  end if;

  select count(distinct e ->> 'character_id'), count(distinct e ->> 'color')
    into v_distinct_characters, v_distinct_colors
  from jsonb_array_elements(p_players) as e;

  if v_distinct_characters <> v_count then
    raise exception 'No se puede repetir un personaje en la misma partida.' using errcode = '22023';
  end if;

  if v_distinct_colors <> v_count then
    raise exception 'Cada personaje debe tener un color distinto.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where (e ->> 'color') not in ('amarillo', 'azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian')
  ) then
    raise exception 'Uno de los colores seleccionados no es válido.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where not exists (
      select 1
      from public.characters as c
      where c.id::text = e ->> 'character_id'
    )
  ) then
    raise exception 'Uno de los personajes no existe.' using errcode = '22023';
  end if;

  if exists (select 1 from public.games where status = 'in_progress') then
    raise exception 'Ya hay una partida en curso. Finalízala o cancélala antes de iniciar otra.'
      using errcode = 'P0001';
  end if;

  -- Guardar qué personajes estaban inactivos antes de iniciar; el trigger de
  -- game_players los activa al entrar en la partida. Si se cancela, se restauran.
  select coalesce(array_agg(c.id), '{}')
    into v_activated_ids
  from public.characters as c
  where c.is_active = false
    and c.id in (
      select (e ->> 'character_id')::uuid
      from jsonb_array_elements(p_players) as e
    );

  insert into public.games (played_on, activated_character_ids)
  values (p_played_on, v_activated_ids)
  returning id into v_game_id;

  insert into public.game_players (game_id, character_id, color)
  select v_game_id, (e ->> 'character_id')::uuid, e ->> 'color'
  from jsonb_array_elements(p_players) as e;

  return v_game_id;

exception
  when invalid_text_representation then
    raise exception 'Los datos de la partida no son válidos.' using errcode = '22023';
  when unique_violation then
    raise exception 'Ya hay una partida en curso o los participantes están repetidos.' using errcode = 'P0001';
end;
$$;

-- ---------------------------------------------------------------------------
-- finish_game: valida y guarda los puestos, y marca la partida como finalizada.
-- p_results: [{"player_id": "<uuid>", "position": 1}, ...]
-- ---------------------------------------------------------------------------
create or replace function public.finish_game(p_game_id uuid, p_results jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_count integer;
  v_results_count integer;
  v_distinct_players integer;
  v_distinct_positions integer;
begin
  if p_game_id is null then
    raise exception 'La partida no es válida.' using errcode = '22023';
  end if;

  select g.status into v_status
  from public.games as g
  where g.id = p_game_id
  for update;

  if not found then
    raise exception 'La partida no existe.' using errcode = 'P0002';
  end if;

  if v_status <> 'in_progress' then
    raise exception 'La partida ya fue finalizada.' using errcode = 'P0001';
  end if;

  if p_results is null or jsonb_typeof(p_results) <> 'array' then
    raise exception 'Los resultados de la partida no son válidos.' using errcode = '22023';
  end if;

  select count(*) into v_count
  from public.game_players
  where game_id = p_game_id;

  if exists (
    select 1
    from jsonb_array_elements(p_results) as e
    where jsonb_typeof(e) <> 'object'
      or not (e ? 'player_id')
      or not (e ? 'position')
      or (e ->> 'position') !~ '^[1-9][0-9]*$'
      or (e ->> 'position')::integer < 1
      or (e ->> 'position')::integer > v_count
  ) then
    raise exception 'Los puestos deben ir del 1 al %.', v_count using errcode = '22023';
  end if;

  select count(*), count(distinct e ->> 'player_id'), count(distinct e ->> 'position')
    into v_results_count, v_distinct_players, v_distinct_positions
  from jsonb_array_elements(p_results) as e;

  if v_results_count <> v_count or v_distinct_players <> v_count or v_distinct_positions <> v_count then
    raise exception 'Debes asignar un puesto único a cada uno de los % participantes.', v_count
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_results) as e
    where not exists (
      select 1
      from public.game_players as gp
      where gp.id::text = e ->> 'player_id'
        and gp.game_id = p_game_id
    )
  ) then
    raise exception 'Los resultados incluyen un participante que no pertenece a la partida.'
      using errcode = '22023';
  end if;

  update public.game_players as gp
  set position = (e ->> 'position')::smallint
  from jsonb_array_elements(p_results) as e
  where gp.id = (e ->> 'player_id')::uuid
    and gp.game_id = p_game_id;

  update public.games
  set status = 'finished', finished_at = now()
  where id = p_game_id;

  -- Los personajes que jugaron quedan activos y con la fecha de hoy.
  update public.characters as c
  set is_active = true,
      last_played_at = now()
  from public.game_players as gp
  where gp.game_id = p_game_id
    and gp.character_id = c.id;

  return p_game_id;

exception
  when invalid_text_representation then
    raise exception 'Los resultados de la partida no son válidos.' using errcode = '22023';
end;
$$;

-- ---------------------------------------------------------------------------
-- update_finished_game: corrige fecha y puestos de una partida ya finalizada.
-- No cambia los participantes: para corregir el roster se elimina y se vuelve
-- a registrar la partida.
-- ---------------------------------------------------------------------------
create or replace function public.update_finished_game(
  p_game_id uuid,
  p_played_on date,
  p_results jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_count integer;
  v_results_count integer;
  v_distinct_players integer;
  v_distinct_positions integer;
begin
  if p_game_id is null then
    raise exception 'La partida no es válida.' using errcode = '22023';
  end if;

  if p_played_on is null then
    raise exception 'La fecha del juego es obligatoria.' using errcode = '22023';
  end if;

  select g.status into v_status
  from public.games as g
  where g.id = p_game_id
  for update;

  if not found then
    raise exception 'La partida no existe.' using errcode = 'P0002';
  end if;

  if v_status <> 'finished' then
    raise exception 'Solo se pueden editar partidas finalizadas.' using errcode = 'P0001';
  end if;

  if p_results is null or jsonb_typeof(p_results) <> 'array' then
    raise exception 'Los resultados de la partida no son válidos.' using errcode = '22023';
  end if;

  select count(*) into v_count
  from public.game_players
  where game_id = p_game_id;

  if exists (
    select 1
    from jsonb_array_elements(p_results) as e
    where jsonb_typeof(e) <> 'object'
      or not (e ? 'player_id')
      or not (e ? 'position')
      or (e ->> 'position') !~ '^[1-9][0-9]*$'
      or (e ->> 'position')::integer < 1
      or (e ->> 'position')::integer > v_count
  ) then
    raise exception 'Los puestos deben ir del 1 al %.', v_count using errcode = '22023';
  end if;

  select count(*), count(distinct e ->> 'player_id'), count(distinct e ->> 'position')
    into v_results_count, v_distinct_players, v_distinct_positions
  from jsonb_array_elements(p_results) as e;

  if v_results_count <> v_count or v_distinct_players <> v_count or v_distinct_positions <> v_count then
    raise exception 'Debes asignar un puesto único a cada uno de los % participantes.', v_count
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_results) as e
    where not exists (
      select 1
      from public.game_players as gp
      where gp.id::text = e ->> 'player_id'
        and gp.game_id = p_game_id
    )
  ) then
    raise exception 'Los resultados incluyen un participante que no pertenece a la partida.'
      using errcode = '22023';
  end if;

  -- Limpiar primero evita choques con la restricción única al intercambiar
  -- puestos (por ejemplo, 1º↔2º). Todo ocurre en la misma transacción.
  update public.game_players
  set position = null
  where game_id = p_game_id;

  update public.game_players as gp
  set position = (e ->> 'position')::smallint
  from jsonb_array_elements(p_results) as e
  where gp.id = (e ->> 'player_id')::uuid
    and gp.game_id = p_game_id;

  update public.games
  set played_on = p_played_on
  where id = p_game_id;

  return p_game_id;

exception
  when invalid_text_representation then
    raise exception 'Los resultados de la partida no son válidos.' using errcode = '22023';
end;
$$;

-- ---------------------------------------------------------------------------
-- record_finished_game: registra manualmente una partida ya jugada en una fecha
-- (por ejemplo, para completar el histórico de un día pasado).
-- p_players: [{"character_id": "<uuid>", "color": "azul", "position": 1}, ...]
-- ---------------------------------------------------------------------------
create or replace function public.record_finished_game(p_played_on date, p_players jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_game_id uuid;
  v_count integer;
  v_distinct_characters integer;
  v_distinct_colors integer;
  v_distinct_positions integer;
begin
  if p_played_on is null then
    raise exception 'La fecha del juego es obligatoria.' using errcode = '22023';
  end if;

  if p_players is null or jsonb_typeof(p_players) <> 'array' then
    raise exception 'Los participantes de la partida no son válidos.' using errcode = '22023';
  end if;

  v_count := jsonb_array_length(p_players);

  if v_count < 2 or v_count > 8 then
    raise exception 'Una partida debe tener entre 2 y 8 personajes.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where jsonb_typeof(e) <> 'object'
      or not (e ? 'character_id')
      or not (e ? 'color')
      or not (e ? 'position')
      or nullif(btrim(e ->> 'character_id'), '') is null
      or nullif(btrim(e ->> 'color'), '') is null
      or (e ->> 'position') !~ '^[1-9][0-9]*$'
      or (e ->> 'position')::integer < 1
      or (e ->> 'position')::integer > v_count
  ) then
    raise exception 'Los puestos deben ir del 1 al %.', v_count using errcode = '22023';
  end if;

  select
    count(distinct e ->> 'character_id'),
    count(distinct e ->> 'color'),
    count(distinct e ->> 'position')
    into v_distinct_characters, v_distinct_colors, v_distinct_positions
  from jsonb_array_elements(p_players) as e;

  if v_distinct_characters <> v_count then
    raise exception 'No se puede repetir un personaje en la misma partida.' using errcode = '22023';
  end if;

  if v_distinct_colors <> v_count then
    raise exception 'Cada personaje debe tener un color distinto.' using errcode = '22023';
  end if;

  if v_distinct_positions <> v_count then
    raise exception 'Debes asignar un puesto único a cada uno de los % participantes.', v_count
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where (e ->> 'color') not in ('amarillo', 'azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian')
  ) then
    raise exception 'Uno de los colores seleccionados no es válido.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_players) as e
    where not exists (
      select 1
      from public.characters as c
      where c.id::text = e ->> 'character_id'
    )
  ) then
    raise exception 'Uno de los personajes no existe.' using errcode = '22023';
  end if;

  insert into public.games (played_on, status, finished_at)
  values (p_played_on, 'finished', now())
  returning id into v_game_id;

  insert into public.game_players (game_id, character_id, color, position)
  select v_game_id, (e ->> 'character_id')::uuid, e ->> 'color', (e ->> 'position')::smallint
  from jsonb_array_elements(p_players) as e;

  return v_game_id;

exception
  when invalid_text_representation then
    raise exception 'Los datos de la partida no son válidos.' using errcode = '22023';
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución: solo usuarios autenticados.
-- ---------------------------------------------------------------------------
revoke all on function public.start_game(date, jsonb) from public;
revoke all on function public.finish_game(uuid, jsonb) from public;
revoke all on function public.update_finished_game(uuid, date, jsonb) from public;
revoke all on function public.record_finished_game(date, jsonb) from public;

grant execute on function public.start_game(date, jsonb) to authenticated;
grant execute on function public.finish_game(uuid, jsonb) to authenticated;
grant execute on function public.update_finished_game(uuid, date, jsonb) to authenticated;
grant execute on function public.record_finished_game(date, jsonb) to authenticated;

revoke all on function public.set_updated_at() from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then
    execute 'revoke execute on function public.start_game(date, jsonb) from anonymous';
    execute 'revoke execute on function public.finish_game(uuid, jsonb) from anonymous';
    execute 'revoke execute on function public.update_finished_game(uuid, date, jsonb) from anonymous';
    execute 'revoke execute on function public.record_finished_game(date, jsonb) from anonymous';
    execute 'revoke execute on function public.set_updated_at() from anonymous';
  end if;
end
$$;
