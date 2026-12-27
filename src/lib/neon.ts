import { createClient } from '@neon/neon-js'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL

/**
 * Las URLs de Neon Auth/Data API son públicas (no son la cadena de conexión de
 * Postgres). Si faltan, la app muestra una pantalla de configuración en vez de
 * romperse.
 */
export const isNeonConfigured = Boolean(authUrl && dataApiUrl)

export const neon = createClient({
  auth: { url: authUrl || 'https://auth.invalid/auth' },
  dataApi: { url: dataApiUrl || 'https://data.invalid/rest/v1' },
})

export const AUTH_USERNAME = 'hauzuer'
const AUTH_EMAIL = import.meta.env.VITE_AUTH_EMAIL || 'hauzuer@parques.local'
// El usuario familiar pedido es "hauzuer"; aceptamos también "hauzeur"
// (el apellido escrito de forma natural) para evitar el error de tipeo.
const AUTH_USERNAME_ALIASES = new Set(['hauzuer', 'hauzeur'])

/**
 * Neon Auth exige contraseñas de al menos 8 caracteres. La familia escribe
 * "parques" en la pantalla de login; la app añade un sufijo interno para
 * cumplir esa política sin cambiar la experiencia de acceso.
 */
const INTERNAL_PASSWORD_SUFFIX = '-familiar'

export function credentialsForLogin(
  username: string,
  password: string,
): { email: string; password: string } | null {
  if (!AUTH_USERNAME_ALIASES.has(username.trim().toLowerCase())) return null
  return { email: AUTH_EMAIL, password: `${password}${INTERNAL_PASSWORD_SUFFIX}` }
}
