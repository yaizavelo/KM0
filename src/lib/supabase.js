import { createClient } from '@supabase/supabase-js'

// La clave publicable es segura en el navegador: los datos están protegidos por las reglas de seguridad (RLS) de la base de datos.
const URL = import.meta.env.VITE_SUPABASE_URL || 'https://phocmxoqglbyruspjiih.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_4NqONkFNovO1OIgxxLP-gA_PMxW9039'

export const sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } })

// Convierte errores técnicos en mensajes claros
export function msgError(e) {
  if (!e) return ''
  const m = (e.message || String(e))
  const code = e.code || ''
  if (code === '23505' || /duplicate key/.test(m)) return 'Ya existe un registro con esos datos (revisa DNI, email o fecha).'
  if (code === '23503' || /foreign key/.test(m)) return 'Este dato depende de otro que no existe o que está en uso.'
  if (code === '23514' || /check constraint/.test(m)) return 'Algún valor no es válido. Revisa los campos.'
  if (code === '23502' || /null value/.test(m)) return 'Falta rellenar algún campo obligatorio.'
  if (code === '42501' || /row-level security/.test(m)) return 'No tienes permiso para hacer esto.'
  if (/Invalid login credentials/.test(m)) return 'Email o contraseña incorrectos.'
  if (/Email not confirmed/.test(m)) return 'Confirma tu email: revisa tu bandeja de entrada.'
  if (/User already registered/.test(m)) return 'Ya hay una cuenta con este email. Inicia sesión.'
  if (/Password should be at least/.test(m)) return 'La contraseña debe tener al menos 6 caracteres.'
  if (code === 'over_email_send_rate_limit' || /email rate limit/i.test(m)) return 'No se ha podido enviar el email de confirmación: Supabase solo permite unos pocos correos por hora. Prueba más tarde o pide al equipo que desactive «Confirm email» en Supabase.'
  if (/you can only request this after/i.test(m)) return 'Has pulsado varias veces seguidas. Espera un minuto y vuelve a intentarlo (solo una vez).'
  if (/rate limit/i.test(m)) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.'
  if (/Failed to fetch|NetworkError/.test(m)) return 'Sin conexión. Comprueba tu internet.'
  return m
}

// Lanza el error de Supabase si lo hay; devuelve los datos si no
export async function q(promise) {
  const { data, error } = await promise
  if (error) throw error
  return data
}
