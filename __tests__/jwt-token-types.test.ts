/** @jest-environment node */

describe('JWT token separation', () => {
  const originalSecret = process.env.JWT_SECRET

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  it('accepts only the correct token class for each verifier', async () => {
    process.env.JWT_SECRET = 'synthetic-test-secret-for-token-type-regression'
    await jest.isolateModulesAsync(async () => {
      const { generateToken, generateRefreshToken, verifyToken, verifyRefreshToken } = await import('@/lib/jwt')
      const accessToken = generateToken('fixture-user', 'fixture@example.invalid')
      const refreshToken = generateRefreshToken('fixture-user')
      expect(verifyToken(accessToken)?.userId).toBe('fixture-user')
      expect(verifyRefreshToken(refreshToken)?.userId).toBe('fixture-user')
      expect(verifyToken(refreshToken)).toBeNull()
      expect(verifyRefreshToken(accessToken)).toBeNull()
    })
  })
})
