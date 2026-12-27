# Parqués Familiar

El marcador de las noches de Parqués de la familia Hauzeur. **No es un juego**: es una webapp para elegir personajes, armar la partida, registrar puestos y llevar el ranking, el historial y el calendario de la casa.

- **Producción:** https://soyjacqueshauzeur.github.io/parques/
- **Repositorio:** https://github.com/soyjacqueshauzeur/parques
- **Neon:** proyecto `quiet-water-28992677` (org `org-bitter-base-45047495`) · [Consola de Neon](https://console.neon.tech/app/projects/quiet-water-28992677/)
- **Stack:** Vite + React + TypeScript + Tailwind CSS v4 + Neon Auth + Neon Data API + Recharts.

## Qué incluye

- **Login simple** con usuario familiar y contraseña. Las altas están deshabilitadas y solo el usuario autorizado puede leer o escribir datos (RLS por `auth.user_id()` + permisos para `authenticated`).
- **Inicio (dashboard):** estadísticas generales, mapa de calor estilo GitHub con los días jugados, calendario mensual con histórico y detalle del día seleccionado.
- **Agregar partida manual:** permite registrar una partida ya jugada en cualquier fecha (personajes, colores y puestos). Se puede **editar** (fecha y puestos) o **eliminar**.
- **Mesa de juego:** se eligen de 2 a 8 personajes; cada uno recibe un color distinto de la paleta de Parqués. Al pulsar **Partida iniciada** se guarda la partida en curso (se retoma si se recarga o cierra sesión). Los puestos se asignan tocando a los personajes en orden de llegada y se finaliza con confirmación.
- **Personajes = jugadores:** 8 fichas base editables (`Personaje 1`…`Personaje 8`), con nombre, foto opcional del repositorio y estado activo/archivado. El color es por partida, no fijo.
- **Ranking:** menor **suma de puestos** gana. Desempate: más victorias, menor promedio, más partidas. Filtros por periodo (todo, año, mes, rango).
- **Ficha del personaje:** suma, partidas, promedio, victorias, podios, % de victorias, evolución (puesto por partida / suma acumulada), distribución de puestos y partidas recientes.
- **Historial:** todas las partidas finalizadas con filtros por personaje y fechas, edición y eliminación.
- **Fotos:** se guardan optimizadas en `public/characters/`; mientras no haya foto se muestra un avatar con la inicial.

## Arquitectura

GitHub Pages solo sirve archivos estáticos, así que el frontend habla directamente con los servicios gestionados de Neon:

```text
Navegador (GitHub Pages, SPA estática)
   ├── Neon Auth (Managed Better Auth)  → login, sesión y JWT
   └── Neon Data API (PostgREST + RLS)  → personajes, partidas y participantes
```

- El bundle solo contiene URLs públicas de Auth/Data API. **La cadena de conexión de Postgres nunca llega al navegador.**
- Las operaciones críticas son funciones SQL atómicas expuestas por RPC: `start_game`, `finish_game`, `update_finished_game`, `record_finished_game`.
- Un trigger y un índice único garantizan que solo exista una partida en curso a la vez.
- Las tablas están en `public`; el esquema `neon_auth` es gestionado por Neon.

### Modelo de datos

| Tabla | Campos relevantes |
| --- | --- |
| `characters` | `id`, `name` (único sin distinguir mayúsculas), `photo_path`, `is_active` |
| `games` | `id`, `played_on` (DATE), `status` (`in_progress` / `finished`), `started_at`, `finished_at` |
| `game_players` | `game_id`, `character_id`, `color`, `position`; únicos por partida: personaje, color y puesto |

### Reglas

- Entre 2 y 8 participantes por partida.
- Colores disponibles: amarillo, azul, rojo, verde, naranja, morado, rosa y cian; no se repiten dentro de una partida.
- Puestos únicos del 1 al N, sin empates (N = número de participantes).
- Solo se pueden editar fecha y puestos de una partida finalizada; para corregir los participantes hay que eliminarla y volver a registrarla.
- Un personaje con partidas no se elimina: se archiva, conservando su historial.

## Desarrollo local

Requisitos: Node.js 22+ (probado con 26), pnpm y Neon CLI (`npm i -g neon@latest`).

```bash
pnpm install
cp .env.example .env.local   # completa las URLs públicas de Neon
pnpm dev
```

Variables necesarias:

| Variable | Dónde se obtiene | ¿Secreta? |
| --- | --- | --- |
| `VITE_NEON_AUTH_URL` | `neon env pull` → `NEON_AUTH_BASE_URL` | No |
| `VITE_NEON_DATA_API_URL` | `neon env pull` → `NEON_DATA_API_URL` | No |
| `VITE_AUTH_EMAIL` | Correo técnico del único usuario (por defecto `hauzuer@parques.local`) | No |

En local, `http://localhost:5173` está permitido por Neon Auth. El proyecto está vinculado con `neon init` (`.neon` + `neon.ts`).

> **CORS de Data API:** en producción está restringido a `https://soyjacqueshauzeur.github.io`. Para probar en local, habilita temporalmente tu origen y restáuralo al terminar:
>
> ```bash
> neon data-api update --database neondb --server-cors-allowed-origins "http://localhost:5173"
> # … pruebas locales …
> neon data-api update --database neondb --server-cors-allowed-origins "https://soyjacqueshauzeur.github.io"
> ```

### Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Chequeo de tipos + build estático en `dist/` con base `/parques/` |
| `pnpm preview` | Sirve el build de producción |
| `pnpm test` | Pruebas unitarias (Vitest) de métricas y calendario |
| `pnpm deploy` | Construye y publica `dist/` en la rama `gh-pages` |
| `pnpm lint` | Oxlint |
| `pnpm photos:optimize <archivo> <slug>` | Recorta a 640×640 WebP, guarda en `public/characters/` y actualiza el manifiesto |
| `pnpm photos:manifest` | Regenera `src/generated/characterPhotos.ts` escaneando `public/characters/` |
| `node --env-file=.env.local scripts/apply-sql.mjs` | Aplica esquema, funciones y seed por HTTPS usando `DATABASE_URL` (sin imprimirla) |

### Base de datos

Los archivos SQL están en `db/`:

- `db/migrations/0001_schema.sql`: tablas, restricciones, triggers, RLS y permisos.
- `db/migrations/0002_functions.sql`: RPCs atómicos y sus permisos.
- `db/seed.sql`: crea las 8 fichas base de forma idempotente (no inserta partidas de ejemplo).

Tras aplicar cambios de esquema hay que refrescar la caché de Data API:

```bash
neon data-api refresh-schema --database neondb
```

### Fotos de personajes

1. Deja la imagen original en `img/` (ignorada por Git) o pásala directamente.
2. Ejecuta `pnpm photos:optimize img/<archivo> <slug>`; por ejemplo `pnpm photos:optimize img/Tita tita`.
3. La foto queda en `public/characters/<slug>.webp` y aparece en el selector de la pantalla **Personajes**.
4. Asigna la foto al personaje desde **Personajes → Editar** (o desde su ficha).

Las fotos se publican con el sitio, por lo que un cambio de foto requiere commit y nuevo despliegue.

## Despliegue en GitHub Pages

El sitio se publica desde la rama `gh-pages` (build estático de `dist/`):

1. Ten las variables `VITE_NEON_AUTH_URL`, `VITE_NEON_DATA_API_URL` y `VITE_AUTH_EMAIL` en `.env.local` (en local) o en el entorno de build. Son URLs públicas, no secretos; `DATABASE_URL` no se usa al construir el frontend.
2. Ejecuta **`pnpm deploy`**: corre las pruebas de tipos y el build, y publica `dist/` en la rama `gh-pages` con el paquete `gh-pages`.
3. En GitHub: **Settings → Pages → Build and deployment → Source:** `Deploy from a branch` → rama `gh-pages`, carpeta `/ (root)` (ya está configurado).

El flujo de trabajo por GitHub Actions no se usa porque el token de `gh` de este equipo no tiene el permiso `workflow`; si más adelante quieres CI automático, autoriza ese permiso y agrega un workflow que ejecute `pnpm test`, `pnpm build` y `actions/deploy-pages`.

En Neon Auth, el origen `https://soyjacqueshauzeur.github.io` debe estar en los dominios confiables (ya está configurado). El proyecto usa la rama `production` del proyecto Neon.

### Notas de seguridad

- No hay registro público: el único usuario se creó antes de deshabilitar las altas y se eliminó el proveedor OAuth compartido de Google.
- RLS solo permite filas al `sub` del usuario autorizado, aunque otro usuario llegara a autenticarse.
- La contraseña familiar es débil por decisión del proyecto (datos sin sensibilidad); Neon Auth exige mínimo 8 caracteres, así que la app añade un sufijo interno al iniciar sesión. No se guarda en el dispositivo.
- GitHub Pages y Neon Auth están en dominios distintos; la sesión usa la cookie `Partitioned` (CHIPS) de Neon, pensada para este escenario. Funciona en navegadores modernos con cookies particionadas; en navegadores muy antiguos que bloquean por completo las cookies de terceros podría no persistir la sesión (en ese caso habría que usar un proxy del mismo origen o un dominio propio).
