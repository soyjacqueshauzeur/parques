-- Parqués Familiar · esquema base
-- Ejecutar con: neon psql -f db/migrations/0001_schema.sql
-- (o psql "$DATABASE_URL" -f ... sin imprimir la cadena de conexión)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Personajes (personaje = jugador)
-- ---------------------------------------------------------------------------
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint characters_name_length check (char_length(btrim(name)) between 1 and 40)
);

create unique index if not exists characters_name_unique
  on public.characters (lower(btrim(name)));

-- ---------------------------------------------------------------------------
-- Partidas
-- ---------------------------------------------------------------------------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  played_on date not null default current_date,
  status text not null default 'in_progress',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Personajes inactivos que se activaron al iniciar esta partida; si se cancela,
  -- vuelven a quedar inactivos.
  activated_character_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint games_status_valid check (status in ('in_progress', 'finished')),
  constraint games_finished_consistency check (
    (status = 'finished' and finished_at is not null)
    or (status = 'in_progress' and finished_at is null)
  )
);

-- Solo puede existir una partida en curso a la vez.
create unique index if not exists games_single_in_progress
  on public.games (status)
  where status = 'in_progress';

create index if not exists games_played_on_idx
  on public.games (played_on desc, started_at desc);

-- ---------------------------------------------------------------------------
-- Participantes de cada partida
-- ---------------------------------------------------------------------------
create table if not exists public.game_players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  character_id uuid not null references public.characters (id) on delete restrict,
  color text not null,
  position smallint,
  created_at timestamptz not null default now(),
  constraint game_players_color_valid check (
    color in ('amarillo', 'azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian')
  ),
  constraint game_players_position_valid check (position is null or position between 1 and 8),
  constraint game_players_game_character_key unique (game_id, character_id),
  constraint game_players_game_color_key unique (game_id, color),
  constraint game_players_game_position_key unique (game_id, position)
);

create index if not exists game_players_character_idx
  on public.game_players (character_id);

-- ---------------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists characters_set_updated_at on public.characters;
create trigger characters_set_updated_at
  before update on public.characters
  for each row execute function public.set_updated_at();

drop trigger if exists games_set_updated_at on public.games;
create trigger games_set_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS y permisos
-- Solo el rol authenticated (el único usuario de la familia) puede leer y
-- escribir. El rol anonymous no recibe permisos.
-- ---------------------------------------------------------------------------
alter table public.characters enable row level security;
alter table public.games enable row level security;
alter table public.game_players enable row level security;

-- Único usuario autorizado: hauzuer@parques.local (neon_auth.user.id).
-- Aunque otro usuario pudiera autenticarse en Neon Auth, RLS no le devuelve
-- ni le permite modificar ninguna fila de la app.
drop policy if exists "authenticated_manage_characters" on public.characters;
drop policy if exists "authenticated_manage_games" on public.games;
drop policy if exists "authenticated_manage_game_players" on public.game_players;

drop policy if exists "app_user_manage_characters" on public.characters;
create policy "app_user_manage_characters"
  on public.characters for all to authenticated
  using ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7')
  with check ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7');

drop policy if exists "app_user_manage_games" on public.games;
create policy "app_user_manage_games"
  on public.games for all to authenticated
  using ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7')
  with check ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7');

drop policy if exists "app_user_manage_game_players" on public.game_players;
create policy "app_user_manage_game_players"
  on public.game_players for all to authenticated
  using ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7')
  with check ((select auth.user_id()) = 'f8ec9bd7-c6fa-41c9-b1c2-6b5c2095fbb7');

grant usage on schema public to authenticated;
grant select, insert, update, delete
  on table public.characters, public.games, public.game_players
  to authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anonymous') then
    execute 'revoke all on table public.characters, public.games, public.game_players from anonymous';
    execute 'revoke all on all sequences in schema public from anonymous';
    execute 'revoke execute on all functions in schema public from anonymous';
  end if;
end
$$;
