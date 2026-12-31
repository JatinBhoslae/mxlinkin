// Shared validation for structured profile and event inputs.
export function validDateRange(start: unknown, end: unknown, strict = false): boolean {
  const parse = (v: unknown) => v == null || v === '' ? null : v instanceof Date ? v.getTime() : typeof v === 'string' ? Date.parse(v) : NaN
  const a = parse(start), b = parse(end)
  return (a === null || Number.isFinite(a)) && (b === null || Number.isFinite(b)) && (a === null || b === null || (strict ? b > a : b >= a))
}
export function validPhone(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || !/^\+?[0-9 ()-]+$/.test(value) || value.length > 32) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}
export function validBirthDate(value: unknown): boolean {
  return value == null || value === '' || (typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now())
}
export function validWebsite(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || value.length > 2048) return false
  try { const u = new URL(value.includes('://') ? value : `https://${value}`); return ['http:', 'https:'].includes(u.protocol) && u.hostname.includes('.') && !u.username && !u.password } catch { return false }
}

export function validFounded(value: unknown): boolean { return value == null || value === '' || (typeof value === 'string' && /^\d{4}$/.test(value) && Number(value) >= 1000 && Number(value) <= new Date().getFullYear()) }
export function validImageReference(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || value.length > 2048) return false
  if (/^\/uploads\/images\/[a-zA-Z0-9_.-]+$/.test(value) && !value.includes('..')) return true
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && !['share.google','drive.google.com','photos.google.com'].includes(u.hostname) } catch { return false }
}
