// Optimiza una foto de personaje: recorte cuadrado 640x640, WebP, y actualiza el manifiesto.
// Uso: pnpm photos:optimize <ruta-de-entrada> <slug>
// Ejemplo: pnpm photos:optimize ~/fotos/ana.jpg ana
import { execFileSync } from 'node:child_process'
import { access, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const [input, rawSlug] = process.argv.slice(2)

if (!input || !rawSlug) {
  console.error('Uso: pnpm photos:optimize <ruta-de-entrada> <slug>')
  process.exit(1)
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const slug = rawSlug
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

if (!slug) {
  console.error('El slug no es válido. Usa letras, números y guiones, por ejemplo: ana o tio-luis.')
  process.exit(1)
}

const inputPath = path.resolve(process.cwd(), input)
const outputDir = path.join(root, 'public', 'characters')
const outputPath = path.join(outputDir, `${slug}.webp`)

try {
  await access(inputPath)
} catch {
  console.error(`No se encontró la imagen de entrada: ${inputPath}`)
  process.exit(1)
}

await mkdir(outputDir, { recursive: true })

try {
  await sharp(inputPath)
    .rotate()
    .resize(640, 640, { fit: 'cover', position: sharp.strategy.attention })
    .webp({ quality: 82, effort: 5 })
    .toFile(outputPath)
} catch (error) {
  console.error(`No se pudo procesar la imagen: ${error instanceof Error ? error.message : error}`)
  console.error('Si la foto viene de un iPhone en HEIC, expórtala como JPG o PNG e inténtalo de nuevo.')
  process.exit(1)
}

console.log(`Foto optimizada: public/characters/${slug}.webp`)

try {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-photo-manifest.mjs')], {
    cwd: root,
    stdio: 'inherit',
  })
} catch {
  console.error('La foto se creó, pero no se pudo actualizar el manifiesto. Ejecuta: pnpm photos:manifest')
  process.exit(1)
}
