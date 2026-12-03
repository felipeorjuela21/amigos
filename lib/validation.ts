/** Reglas de validación compartidas por el formulario y la API. */

export const EMAIL_MAX = 254
export const NAME_MIN = 2
export const NAME_MAX = 60

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Un correo = una cuenta: "Camila@Correo.com " y "camila@correo.com" son la misma. */
export function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value)
  if (!email || email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) return 'Escribe un correo válido, por ejemplo camila@correo.com.'
  return null
}

export function validateName(value: string): string | null {
  const clean = value.trim()
  if (clean.length < NAME_MIN || clean.length > NAME_MAX) return `Tu nombre debe tener entre ${NAME_MIN} y ${NAME_MAX} caracteres.`
  return null
}
