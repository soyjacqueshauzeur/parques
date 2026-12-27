/** Resuelve una ruta de foto relativa a la base pública de la app (/parques/ en producción). */
export function photoUrl(photoPath: string | null | undefined): string | null {
  if (!photoPath) return null
  if (/^(https?:|data:|blob:)/i.test(photoPath)) return photoPath
  return `${import.meta.env.BASE_URL}${photoPath.replace(/^\/+/, '')}`
}
