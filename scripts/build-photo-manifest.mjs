// Escanea public/characters y genera el manifiesto de fotos disponibles.
// Uso: pnpm photos:manifest
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const photosDir = path.join(root, 'public', 'characters')
const outFile = path.join(root, 'src', 'generated', 'characterPhotos.ts')
const allowed = /\.(webp|png|jpe?g|avif)$/i

function labelFromFile(file) {
  return path
    .basename(file, path.extname(file))
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\p{L}/gu, (letter) => letter.toUpperCase())
}

await mkdir(photosDir, { recursive: true })
await mkdir(path.dirname(outFile), { recursive: true })

const files = (await readdir(photosDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && allowed.test(entry.name) && !entry.name.startsWith('.'))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, 'es'))

const entries = files.map((file) => ({
  file,
  name: labelFromFile(file),
  path: `characters/${file}`,
}))

const content = `// Archivo generado automáticamente por scripts/build-photo-manifest.mjs.
// No editar a mano: agrega las imágenes en public/characters y ejecuta \`pnpm photos:manifest\`.

export interface CharacterPhoto {
  file: string
  name: string
  path: string
}

export const CHARACTER_PHOTOS: CharacterPhoto[] = ${JSON.stringify(entries, null, 2)}
`

await writeFile(outFile, content, 'utf8')
console.log(`Manifiesto actualizado: ${entries.length} foto(s) en public/characters.`)
