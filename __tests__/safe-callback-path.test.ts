import { safeCallbackPath } from '@/lib/safe-callback-path'

describe('sign-in return path', () => {
  it('keeps a local path with query parameters and an anchor', () => {
    expect(safeCallbackPath('/search/people?name=Test#results')).toBe('/search/people?name=Test#results')
  })

  it.each([null, '', 'settings', 'https://example.invalid', '//example.invalid'])(
    'uses the feed for destination %s',
    destination => expect(safeCallbackPath(destination)).toBe('/feed'),
  )
})
