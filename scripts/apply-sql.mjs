// Aplica archivos SQL al proyecto Neon por HTTPS (sin abrir el puerto 5432).
// Uso: node --env-file=.env.local scripts/apply-sql.mjs [archivo.sql ...]
// Sin argumentos aplica, en orden, el esquema, las funciones RPC y el seed.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { neon } from '@neondatabase/serverless'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaults = [
  'db/migrations/0001_schema.sql',
  'db/migrations/0002_functions.sql',
  'db/migrations/0003_last_played.sql',
  'db/seed.sql',
]
const files = process.argv.slice(2).length > 0 ? process.argv.slice(2) : defaults

/** Divide SQL en sentencias respetando comillas, $$ y comentarios. */
export function splitSqlStatements(sqlText) {
  const statements = []
  let current = ''
  let state = 'normal'
  let dollarTag = null
  let i = 0
  const length = sqlText.length

  const push = () => {
    const visible = current
      .replace(/--.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim()
    if (visible.length > 0) statements.push(current.trim())
    current = ''
  }

  while (i < length) {
    const char = sqlText[i]
    const next = sqlText[i + 1]

    if (state === 'normal') {
      if (char === '-' && next === '-') {
        current += '--'
        i += 2
        state = 'lineComment'
        continue
      }
      if (char === '/' && next === '*') {
        current += '/*'
        i += 2
        state = 'blockComment'
        continue
      }
      if (char === "'") {
        current += char
        i += 1
        state = 'single'
        continue
      }
      if (char === '"') {
        current += char
        i += 1
        state = 'double'
        continue
      }
      if (char === '$') {
        const match = /^\$[A-Za-z_]*\$/.exec(sqlText.slice(i))
        if (match) {
          dollarTag = match[0]
          current += dollarTag
          i += dollarTag.length
          state = 'dollar'
          continue
        }
      }
      if (char === ';') {
        push()
        i += 1
        continue
      }
      current += char
      i += 1
    } else if (state === 'lineComment') {
      current += char
      i += 1
      if (char === '\n') state = 'normal'
    } else if (state === 'blockComment') {
      if (char === '*' && next === '/') {
        current += '*/'
        i += 2
        state = 'normal'
      } else {
        current += char
        i += 1
      }
    } else if (state === 'single') {
      current += char
      i += 1
      if (char === "'") {
        if (next === "'") {
          current += next
          i += 1
        } else {
          state = 'normal'
        }
      }
    } else if (state === 'double') {
      current += char
      i += 1
      if (char === '"') {
        if (next === '"') {
          current += next
          i += 1
        } else {
          state = 'normal'
        }
      }
    } else if (state === 'dollar') {
      if (sqlText.startsWith(dollarTag, i)) {
        current += dollarTag
        i += dollarTag.length
        state = 'normal'
      } else {
        current += char
        i += 1
      }
    }
  }

  push()
  return statements
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    console.error('Falta DATABASE_URL. Ejecuta con: node --env-file=.env.local scripts/apply-sql.mjs')
    process.exit(1)
  }

  const sql = neon(connectionString)

  for (const file of files) {
    const fullPath = path.resolve(root, file)
    const text = await readFile(fullPath, 'utf8')
    const statements = splitSqlStatements(text)
    try {
      for (const statement of statements) {
        await sql.query(statement)
      }
      console.log(`✓ Aplicado: ${file} (${statements.length} sentencias)`)
    } catch (error) {
      console.error(`✗ Error aplicando ${file}: ${error instanceof Error ? error.message : error}`)
      process.exit(1)
    }
  }
}
