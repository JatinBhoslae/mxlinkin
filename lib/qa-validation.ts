// QA remediation: shared input and date validation.
// Shared validation for structured profile and event inputs.
// QA remediation (validDateRange): shared input and date validation.
export function validDateRange(start: unknown, end: unknown, strict = false): boolean {
  const parse = (v: unknown) => v == null || v === '' ? null : v instanceof Date ? v.getTime() : typeof v === 'string' ? Date.parse(v) : NaN
  const a = parse(start), b = parse(end)
  return (a === null || Number.isFinite(a)) && (b === null || Number.isFinite(b)) && (a === null || b === null || (strict ? b > a : b >= a))
}
// QA remediation (validPhone): shared input and date validation.
// QA: supported country calling codes and national number lengths. Length/format is not ownership verification.
export const PHONE_COUNTRIES = [
 {code:'91',label:'India',lengths:[10]}, {code:'1',label:'US / Canada',lengths:[10]},
 {code:'44',label:'United Kingdom',lengths:[10]}, {code:'61',label:'Australia',lengths:[9]},
 {code:'65',label:'Singapore',lengths:[8]}, {code:'971',label:'United Arab Emirates',lengths:[8,9]},
 {code:'49',label:'Germany',lengths:[7,8,9,10,11]}, {code:'33',label:'France',lengths:[9]},
 {code:'81',label:'Japan',lengths:[9,10]}, {code:'92',label:'Pakistan',lengths:[10]},
 {code:'880',label:'Bangladesh',lengths:[10]}, {code:'94',label:'Sri Lanka',lengths:[9]},
 {code:'977',label:'Nepal',lengths:[8,10]}, {code:'27',label:'South Africa',lengths:[9]},
 {code:'64',label:'New Zealand',lengths:[8,9,10]}, {code:'966',label:'Saudi Arabia',lengths:[9]}
]
export function splitPhone(value: string): {code:string; national:string} {
 const clean=value.trim().replace(/[ ()-]/g,'');
 if(clean.startsWith('+')) {const country=PHONE_COUNTRIES.find(c=>clean.slice(1).startsWith(c.code)); if(country)return {code:country.code,national:clean.slice(country.code.length+1)}; return {code:'',national:clean.slice(1)}}
 return {code:'91',national:clean};
}
export function validPhone(value: unknown): boolean {
 if(value==null || value==='')return true;
 if(typeof value!=='string' || !/^\+[1-9][0-9 ()-]*$/.test(value) || value.length>32)return false;
 const {code,national}=splitPhone(value);const country=PHONE_COUNTRIES.find(c=>c.code===code);
 return Boolean(country && /^\d+$/.test(national) && country.lengths.includes(national.length) && code.length+national.length<=15 && !/^0+$/.test(national));
}
// QA remediation (validBirthDate): shared input and date validation.
export function validBirthDate(value: unknown): boolean {
  return value == null || value === '' || (typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now())
}
// QA remediation (validWebsite): shared input and date validation.
// QA: require a well-formed absolute HTTP(S) URL, not an arbitrary hostname or credentials.
export function validWebsite(value: unknown): boolean {
 if(value==null || value==='')return true;
 if(typeof value!=='string' || value.length>2048 || !/^https?:\/\//i.test(value) || /\s/.test(value))return false;
 try {const u=new URL(value);const labels=u.hostname.split('.');return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&labels.length>=2&&/^[a-z]{2,63}$/i.test(labels[labels.length-1])&&labels.every(l=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(l))}catch{return false}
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
  if (!validPhone(fields.contactPhone)) errors.contactPhone = 'Choose a country code and enter a valid national phone number.';
  if (!validBirthDate(fields.birthday)) errors.birthday = 'Enter a valid birthday that is not in the future.';
  if (!validWebsite(fields.website)) errors.website = 'Enter a valid HTTP or HTTPS website URL.';
  return errors
}
