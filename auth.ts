import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import Microsoft from "next-auth/providers/microsoft-entra-id"
import Apple from "next-auth/providers/apple"
import { prisma } from "./lib/db"
import { object, string } from "zod"
import bcrypt from "bcryptjs"

const isProduction = process.env.NODE_ENV === 'production'
const isNextBuildPhase = process.env.NEXT_PHASE === 'phase-production-build'
const enforceRuntimeProductionGuards = isProduction && !isNextBuildPhase
const nextAuthSecret = process.env.NEXTAUTH_SECRET || ''
const nextAuthUrl = process.env.NEXTAUTH_URL || ''

if (enforceRuntimeProductionGuards && nextAuthSecret.length < 32) {
  throw new Error('NEXTAUTH_SECRET must be set and at least 32 characters in production')
}

if (enforceRuntimeProductionGuards && !nextAuthUrl.startsWith('https://') && !nextAuthUrl.includes('localhost')) {
  throw new Error('NEXTAUTH_URL must use https:// in production')
}

const signInSchema = object({
  email: string()
    .min(1, "Email is required")
    .email("Invalid email"),
  password: string()
    .min(1, "Password is required")
    .min(8, "Password must be more than 8 characters")
    .max(128, "Password must be less than 128 characters"),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        try {
          const { email, password } = await signInSchema.parseAsync(credentials)

          const existing = await prisma.user.findUnique({ where: { email } })
          if (!existing?.passwordHash || existing.status !== 'ACTIVE') {
            return null
          }

          const ok = await bcrypt.compare(password, existing.passwordHash)
          if (!ok) return null

          return { id: existing.id, email: existing.email, name: existing.name ?? null, image: existing.image ?? null }
        } catch {
          return null
        }
      },
    }),
    // OAuth Providers
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Microsoft({
      clientId: process.env.MICROSOFT_ENTRA_ID_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_ENTRA_ID_CLIENT_SECRET,
    }),
    Apple({
      clientId: process.env.APPLE_ID,
      clientSecret: process.env.APPLE_SECRET,
    }),
  ],
  session: {
    strategy: "jwt", // Changed to JWT for credentials provider support
  },
  callbacks: {
    async signIn({ account }) {
      // Allow OAuth sign-in
      if (account?.provider && account?.provider !== "credentials") {
        return true
      }
      return true
    },
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id
        token.email = user.email
        token.name = user.name
        token.picture = user.image
        const account = user.id ? await prisma.user.findUnique({
          where: { id: user.id },
          select: { isAdmin: true, status: true },
        }) : null
        token.isAdmin = account?.status === 'ACTIVE' && account.isAdmin
      }

      if (trigger === "update" && typeof token.id === "string") {
        const updatedUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { email: true, name: true, image: true, isAdmin: true, status: true },
        })

        if (updatedUser) {
          token.email = updatedUser.email
          token.name = updatedUser.name
          token.picture = updatedUser.image
        }
        token.isAdmin = updatedUser?.status === 'ACTIVE' && updatedUser.isAdmin
      }

      return token
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = (token.id as string) || (token.sub as string)
        session.user.isAdmin = token.isAdmin === true
        session.user.email = token.email as string
        session.user.name = token.name as string | null
        session.user.image = token.picture as string | null
      }
      return session
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  // Keep defaults; you can customize pages/callbacks later
})
