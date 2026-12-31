// QA remediation: shared input and date validation.
// Shared validation for structured profile and event inputs.
// QA remediation (validDateRange): shared input and date validation.
export function validDateRange(start: unknown, end: unknown, strict = false): boolean {
  const parse = (v: unknown) => v == null || v === '' ? null : v instanceof Date ? v.getTime() : typeof v === 'string' ? Date.parse(v) : NaN
  const a = parse(start), b = parse(end)
  return (a === null || Number.isFinite(a)) && (b === null || Number.isFinite(b)) && (a === null || b === null || (strict ? b > a : b >= a))
}
// QA remediation (validPhone): shared input and date validation.
export function validPhone(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || !/^\+?[0-9 ()-]+$/.test(value) || value.length > 32) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}
// QA remediation (validBirthDate): shared input and date validation.
export function validBirthDate(value: unknown): boolean {
  return value == null || value === '' || (typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now())
}
// QA remediation (validWebsite): shared input and date validation.
export function validWebsite(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || value.length > 2048) return false
  try { const u = new URL(value.includes('://') ? value : `https://${value}`); return ['http:', 'https:'].includes(u.protocol) && u.hostname.includes('.') && !u.username && !u.password } catch { return false }
}

// QA remediation (validFounded): shared input and date validation.
export function validFounded(value: unknown): boolean { return value == null || value === '' || (typeof value === 'string' && /^\d{4}$/.test(value) && Number(value) >= 1000 && Number(value) <= new Date().getFullYear()) }
// QA remediation (validImageReference): shared input and date validation.
export function validImageReference(value: unknown): boolean {
  if (value == null || value === '') return true
  if (typeof value !== 'string' || value.length > 2048) return false
  if (/^\/uploads\/images\/[a-zA-Z0-9_.-]+$/.test(value) && !value.includes('..')) return true
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && !['share.google','drive.google.com','photos.google.com'].includes(u.hostname) } catch { return false }
}

// QA: return only the validation errors for fields actually rejected.
export function profileFieldErrors(fields: { contactPhone?: unknown; birthday?: unknown; website?: unknown }): Record<string,string> {
  const errors: Record<string,string> = {}
  if (!validPhone(fields.contactPhone)) errors.contactPhone = 'Enter a valid phone number (7–15 digits).';
  if (!validBirthDate(fields.birthday)) errors.birthday = 'Enter a valid birthday that is not in the future.';
  if (!validWebsite(fields.website)) errors.website = 'Enter a valid HTTP or HTTPS website URL.';
  return errors
}
