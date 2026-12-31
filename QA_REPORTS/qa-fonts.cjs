// Next.js's internal test hook accepts a URL-to-CSS dictionary.
module.exports = new Proxy({}, {
  get(_target, url) {
    if (typeof url !== 'string') return undefined
    const font = new URL(url).searchParams.get('family')?.split(':')[0]
    if (!['Geist', 'Geist Mono'].includes(font)) return undefined
    return `@font-face { font-family: '${font}'; font-style: normal; font-weight: 100 900; src: local('Arial'); }`
  },
})
