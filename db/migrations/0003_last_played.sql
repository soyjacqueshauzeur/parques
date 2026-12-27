-- Agregar campo last_played_at para rastrear cuándo jugó cada personaje por última vez
-- y marcar automáticamente como inactivos los que no juegan en más de 7 días

-- 1. Agregar columna last_played_at
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS last_played_at timestamptz;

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

-- 3. Función para actualizar last_played_at cuando se registra una partida
CREATE OR REPLACE FUNCTION public.update_character_last_played()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Actualizar last_played_at para todos los personajes en esta partida
  UPDATE public.characters
  SET last_played_at = (
    SELECT finished_at FROM public.games WHERE id = NEW.game_id
  )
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
  UPDATE public.characters
  SET is_active = false
  WHERE is_active = true
    AND (
      -- Personajes que jugaron hace más de 7 días
      (last_played_at IS NOT NULL AND last_played_at < NOW() - INTERVAL '7 days')
      OR
      -- Personajes que nunca han jugado y fueron creados hace más de 7 días
      (last_played_at IS NULL AND created_at < NOW() - INTERVAL '7 days')
    );
END;
$$;

-- 6. Permisos
GRANT EXECUTE ON FUNCTION public.deactivate_stale_characters() TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_character_last_played() TO authenticated;
