-- Parqués Familiar · datos iniciales
-- Crea las 8 fichas base editables. No inserta partidas de ejemplo.
-- Es idempotente: se puede ejecutar más de una vez sin duplicar personajes.

insert into public.characters (name)
select v.name
from (
  values
    ('Personaje 1'),
    ('Personaje 2'),
    ('Personaje 3'),
    ('Personaje 4'),
    ('Personaje 5'),
    ('Personaje 6'),
    ('Personaje 7'),
    ('Personaje 8')
) as v(name)
where not exists (
  select 1
  from public.characters as c
  where lower(btrim(c.name)) = lower(btrim(v.name))
);
