-- Agregar campo last_played_at para rastrear cuándo jugó cada personaje por última vez
-- y marcar automáticamente como inactivos los que no juegan en más de 7 días

-- 1. Agregar columna last_played_at
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS last_played_at timestamptz;

-- Personajes inactivos activados al iniciar una partida (para restaurarlos si se cancela).
ALTER TABLE public.games
  ADD COLUMN IF NOT EXISTS activated_character_ids uuid[] NOT NULL DEFAULT '{}';

-- 2. Actualizar last_played_at con la fecha de la última partida de cada personaje
UPDATE public.characters AS c
SET last_played_at = (
  SELECT MAX(g.finished_at)
  FROM public.game_players AS gp
  JOIN public.games AS g ON g.id = gp.game_id
  WHERE gp.character_id = c.id
    AND g.status = 'finished'
)
WHERE EXISTS (
  SELECT 1
  FROM public.game_players AS gp
  JOIN public.games AS g ON g.id = gp.game_id
  WHERE gp.character_id = c.id
    AND g.status = 'finished'
);

-- 3. Función para actualizar last_played_at cuando se registra una partida.
-- Al entrar en una partida (en curso o finalizada) el personaje queda activo,
-- aunque antes estuviera inactivo.
CREATE OR REPLACE FUNCTION public.update_character_last_played()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_finished_at timestamptz;
BEGIN
  SELECT g.finished_at INTO v_finished_at
  FROM public.games AS g
  WHERE g.id = NEW.game_id;

  UPDATE public.characters
  SET is_active = true,
      last_played_at = COALESCE(v_finished_at, now())
  WHERE id = NEW.character_id;

  RETURN NEW;
END;
$$;

-- 4. Trigger en game_players para actualizar last_played_at
DROP TRIGGER IF EXISTS game_players_update_last_played ON public.game_players;
CREATE TRIGGER game_players_update_last_played
  AFTER INSERT ON public.game_players
  FOR EACH ROW
  EXECUTE FUNCTION public.update_character_last_played();

-- 5. Función para marcar como inactivos los personajes que no juegan en 7 días
CREATE OR REPLACE FUNCTION public.deactivate_stale_characters()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.characters AS c
  SET is_active = false
  WHERE c.is_active = true
    AND (
      -- Personajes que jugaron hace más de 7 días
      (c.last_played_at IS NOT NULL AND c.last_played_at < NOW() - INTERVAL '7 days')
      OR
      -- Personajes que nunca han jugado y fueron creados hace más de 7 días
      (c.last_played_at IS NULL AND c.created_at < NOW() - INTERVAL '7 days')
    )
    -- No desactivar a quien está jugando una partida en curso.
    AND NOT EXISTS (
      SELECT 1
      FROM public.game_players AS gp
      JOIN public.games AS g ON g.id = gp.game_id
      WHERE gp.character_id = c.id
        AND g.status = 'in_progress'
    );
END;
$$;

-- 6. Cancelar una partida en curso: si algún personaje estaba inactivo antes
-- de iniciarla, vuelve a quedar inactivo (no jugó).
CREATE OR REPLACE FUNCTION public.cancel_game(p_game_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_status text;
  v_activated_ids uuid[];
BEGIN
  IF p_game_id IS NULL THEN
    RAISE EXCEPTION 'La partida no es válida.' USING errcode = '22023';
  END IF;

  SELECT g.status, g.activated_character_ids
    INTO v_status, v_activated_ids
  FROM public.games AS g
  WHERE g.id = p_game_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La partida no existe.' USING errcode = 'P0002';
  END IF;

  IF v_status <> 'in_progress' THEN
    RAISE EXCEPTION 'Solo se puede cancelar una partida en curso.' USING errcode = 'P0001';
  END IF;

  DELETE FROM public.games WHERE id = p_game_id;

  IF COALESCE(array_length(v_activated_ids, 1), 0) > 0 THEN
    UPDATE public.characters AS c
    SET is_active = false,
        last_played_at = (
          SELECT MAX(g.finished_at)
          FROM public.game_players AS gp
          JOIN public.games AS g ON g.id = gp.game_id
          WHERE gp.character_id = c.id
            AND g.status = 'finished'
        )
    WHERE c.id = ANY(v_activated_ids);
  END IF;
END;
$$;

-- 7. Permisos
GRANT EXECUTE ON FUNCTION public.deactivate_stale_characters() TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_character_last_played() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_game(uuid) TO authenticated;
