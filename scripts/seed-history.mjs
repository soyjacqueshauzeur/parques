// Genera el histórico de partidas desde octubre hasta diciembre 2026
// Uso: node --env-file=.env.local scripts/seed-history.mjs
import { neon } from '@neondatabase/serverless'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('Falta DATABASE_URL. Ejecuta con: node --env-file=.env.local scripts/seed-history.mjs')
  process.exit(1)
}

const sql = neon(connectionString)

// Mapeo de personajes
const CHARACTERS = {
  Tita: '66854d90-f1fe-447f-a48e-c127ff0bb778',
  Alfredo: '85f813e3-df20-4ec5-9b0f-57cc3a8bcb4c',
  Andres: '14f83120-1b73-4e2e-be92-b09f223b5d95',
  Lissette: '251f5399-e639-4356-a2f8-2f1e7967f3ff',
  'La Mona': '400a6952-aa01-4f51-a46c-33410c19c88e',
  Fer: 'b1977d4e-6b93-418f-b465-188e43a80a8b',
  Armando: '6b4de546-4452-41c3-9b43-06c6a5777885',
  Arturo: 'fbf15906-c8e1-4f72-b731-b7de5bc05489',
  Amparo: '878409e4-f457-437a-8b4a-c191138a34a1',
  Jennifer: 'd5a20db3-3492-4bc3-95e2-b3d2b3d41986',
  Mario: '8fb1b4ba-5ccb-4e82-bc4e-84a51c671c6e',
  Yako: '4a336df8-cfb8-44c8-b03f-2e4ce48ae865',
}

const COLORS = ['amarillo', 'azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian']

// Datos: [fecha, ganadores[], incluyeMona]
// Clarita = Tita = Abuela, Fernando = Fer
// "Abuela 7 juegos en 5 días a Octubre 2" = Tita ganó 7 juegos en Oct 2,4,7,8,9
const GAMES = [
  // Octubre 2026 - Tita: 7 victorias en 5 días (Oct 2,4,7,8,9)
  ['2026-10-02', ['Tita', 'Tita'], false],  // 2 juegos
  ['2026-10-04', ['Tita', 'Tita'], false],  // 2 juegos
  ['2026-10-07', ['Tita'], false],          // 1 juego
  ['2026-10-08', ['Tita'], false],          // 1 juego
  ['2026-10-09', ['Tita'], false],          // 1 juego
  ['2026-10-10', ['Lissette'], false],
  ['2026-10-11', ['Andres', 'Andres'], false],
  ['2026-10-13', ['Tita'], false],
  ['2026-10-14', ['Alfredo', 'Andres'], false],
  ['2026-10-15', ['Lissette'], false],
  ['2026-10-16', ['Andres'], false],
  ['2026-10-17', ['Lissette', 'Lissette'], false],
  ['2026-10-19', ['Andres'], false],
  ['2026-10-20', ['Andres'], false],
  ['2026-10-21', ['Andres'], false],
  ['2026-10-22', ['Alfredo'], false],
  ['2026-10-23', ['Andres'], false],
  ['2026-10-24', ['Tita'], false],
  ['2026-10-25', ['Andres'], false],
  ['2026-10-26', ['Tita'], false],
  ['2026-10-27', ['Tita', 'Tita'], false],
  ['2026-10-28', ['Lissette'], false],
  ['2026-10-29', ['Tita'], false],
  ['2026-10-30', ['Alfredo'], false],
  
  // Noviembre 2026
  ['2026-11-02', ['Andres'], false],
  ['2026-11-03', ['Alfredo', 'Tita'], false],
  ['2026-11-04', ['Tita'], false],
  ['2026-11-05', ['Tita'], false],
  ['2026-11-06', ['Tita', 'Tita', 'Armando'], false],
  ['2026-11-07', ['Andres'], false],
  ['2026-11-08', ['Alfredo'], false],
  ['2026-11-09', ['Armando', 'Alfredo', 'Armando'], false],
  ['2026-11-10', ['Armando'], false],
  ['2026-11-11', ['Lissette'], false],
  ['2026-11-12', ['Lissette'], false],
  ['2026-11-13', ['La Mona'], true],
  ['2026-11-14', ['Lissette'], false],
  ['2026-11-15', ['Tita'], false],
  ['2026-11-16', ['Fer'], false],
  ['2026-11-17', ['Tita'], false],
  ['2026-11-18', ['Alfredo'], false],
  ['2026-11-19', ['Andres'], false],
  ['2026-11-20', ['Andres'], false],
  ['2026-11-21', ['Andres'], false],
  ['2026-11-22', ['Alfredo'], false],
  ['2026-11-23', ['Lissette', 'Alfredo'], false],
  ['2026-11-26', ['Alfredo'], false],
  ['2026-11-27', ['Tita'], false],
  ['2026-11-30', ['Lissette'], false],
  
  // Diciembre 2026
  ['2026-12-01', ['Lissette'], false],
  ['2026-12-02', ['Lissette'], false],
  ['2026-12-03', ['Tita'], false],
  ['2026-12-04', ['Alfredo'], false],
  ['2026-12-05', ['Tita'], false],
  ['2026-12-06', ['Lissette'], false],
  ['2026-12-08', ['Lissette'], false],
  ['2026-12-10', ['Lissette'], false],
  ['2026-12-13', ['Andres'], false],
  ['2026-12-15', ['Alfredo'], false],
]

function shuffle(array) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function generateGame(date, winners, includesMona) {
  const basePlayers = ['Tita', 'Alfredo', 'Lissette', 'Andres']
  const players = includesMona ? ['Tita', 'Alfredo', 'Lissette', 'La Mona', 'Fer'] : basePlayers
  const playerCount = players.length
  
  const availableColors = shuffle(COLORS)
  const colorMap = {}
  players.forEach((p, i) => {
    colorMap[p] = availableColors[i]
  })
  
  const games = []
  const totalGames = winners.length
  
  for (let g = 0; g < totalGames; g++) {
    const winner = winners[g]
    const nonWinners = players.filter(p => p !== winner)
    const shuffledOthers = shuffle(nonWinners)
    
    const playerResults = [{ name: winner, position: 1, color: colorMap[winner] }]
    shuffledOthers.forEach((p, idx) => {
      playerResults.push({ name: p, position: idx + 2, color: colorMap[p] })
    })
    
    games.push({
      date,
      players: playerResults.map(p => ({
        character_id: CHARACTERS[p.name],
        color: p.color,
        position: p.position,
      })),
    })
  }
  
  return games
}

async function main() {
  console.log('Generando histórico de partidas...')
  let totalGames = 0
  
  for (const [date, winners, includesMona] of GAMES) {
    const games = generateGame(date, winners, includesMona)
    
    for (const game of games) {
      try {
        await sql.query(`
          SELECT record_finished_game($1, $2::jsonb)
        `, [game.date, JSON.stringify(game.players)])
        totalGames++
      } catch (error) {
        console.error(`Error en ${date} (${game.players.length} jugadores):`, error.message)
      }
    }
  }
  
  console.log(`✓ Registradas ${totalGames} partidas`)
}

main().catch(console.error)
