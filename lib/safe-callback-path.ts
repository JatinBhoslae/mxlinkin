export function safeCallbackPath(value?: string | null): string {
  if (!value?.startsWith('/') || value.startsWith('//') ||
      [...value].some(char => char === '\\' || char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) {
    return '/feed'
  }
  const url = new URL(value, 'https://mxlinkin.invalid')
  if (url.origin !== 'https://mxlinkin.invalid' || url.pathname.startsWith('//')) return '/feed'
  return url.pathname + url.search + url.hash
}
