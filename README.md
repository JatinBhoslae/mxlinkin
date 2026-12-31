# LinkedIn Clone - Web Application

A full-featured professional networking platform built with **Next.js 16**, **React 19**, **TypeScript**, **Prisma**, and **PostgreSQL**. Includes complete authentication with Auth.js v5, user profiles, and optional AWS S3 integration.

## 🚀 Quick Start

### Prerequisites

- **Node.js 24.x LTS** (use nvm: `nvm use`)
- **PostgreSQL** running (docker-compose recommended)
- **Docker** (optional, for postgres + MinIO)

### 1. Environment Setup

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then fill in your values:

```bash
# Database (required)
DATABASE_URL="postgresql://user:password@localhost:5432/linkedin_clone"

# Auth Secret (generate with: npx auth secret)
AUTH_SECRET="your-generated-secret-here"

# S3 Storage (optional, set S3_ENABLED=false to skip)
S3_ENABLED=true
S3_ENDPOINT="http://localhost:9000"  # MinIO or AWS S3
S3_BUCKET="linkedin-clone"
S3_REGION="us-east-1"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin"

# Optional gated systems (disabled by default; enable from Admin after config)
CONTACTS_IMPORT_ENABLED=false
VIDEO_PROCESSING_ENABLED=false
WEBRTC_TURN_ENABLED=false
```

Optional rollout configuration for the newly gated systems:

```bash
# Contacts import OAuth callbacks
GOOGLE_CONTACTS_REDIRECT_URI="http://localhost:3069/api/contacts/import/google/callback"
OUTLOOK_CONTACTS_REDIRECT_URI="http://localhost:3069/api/contacts/import/outlook/callback"

# TURN relay for WebRTC
TURN_SERVER_URL="turn:turn.example.com:3478"
TURN_USERNAME="turn-user"
TURN_CREDENTIAL="turn-password"
# Preferred for coturn shared-secret mode
TURN_SECRET="shared-secret"

# Production video/transcoding providers (optional)
MUX_TOKEN_ID="your-mux-token-id"
MUX_TOKEN_SECRET="your-mux-token-secret"
CLOUDINARY_CLOUD_NAME="your-cloudinary-cloud-name"
CLOUDINARY_API_KEY="your-cloudinary-api-key"
CLOUDINARY_API_SECRET="your-cloudinary-api-secret"
CLOUDINARY_UPLOAD_PREFIX="https://api.cloudinary.com"
```

After the server credentials are in place, enable each system from the admin dashboard feature flags panel. CSV contacts import and the local video pipeline work without third-party providers; Google and Outlook import plus TURN relay require the credentials above.

### 2. Start the Database

Option A: Use Docker Compose:

```bash
docker-compose up -d
# PostgreSQL on localhost:5432
# MinIO on localhost:9000
```

Option B: Use your own PostgreSQL instance (update `DATABASE_URL`).

### 3. Install Dependencies & Configure

```bash
npm install
npx prisma generate
npx prisma db push
npx auth secret  # Generate AUTH_SECRET and add to .env.local
```

### 4. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

### 5. Demo Credentials

The app uses an **auto-signup system** - any credentials you enter on login will automatically create a new account. Here are some suggested demo accounts:

**Quick Setup (Optional):**
Run the seed script to pre-populate 5 demo users:
```bash
npm run seed
```

**Pre-seeded Demo Accounts:**
- Email: `demo1@example.com` | Password: `DemoPassword123`
- Email: `demo2@example.com` | Password: `DemoPassword123`
- Email: `alice.johnson@linkedin.com` | Password: `AlicePass123!`
- Email: `bob.smith@linkedin.com` | Password: `BobSmith456!`
- Email: `carol.white@linkedin.com` | Password: `CarolPass789!`

**Or Create Your Own:**
1. Go to [http://localhost:3000/auth/signin](http://localhost:3000/auth/signin)
2. Enter any email and password (min 8 characters)
3. If it's the first login with that email, a new account is created automatically
4. If the email exists, it validates the password
5. You'll be redirected to the dashboard

This allows for quick testing without needing a separate registration flow!

## 📋 Features

### ✅ Authentication (Complete)

- **Credentials Provider**: Email/password signup and signin
- **Password Hashing**: bcryptjs with 10 salt rounds
- **Session Management**: Database-backed sessions via Prisma adapter
- **Protected Routes**: Middleware enforces auth on `/dashboard`, `/profile`, `/settings`
- **Pages**:
  - `/auth/signin` - Sign in form with validation
  - `/auth/signup` - Sign up form with auto-profile creation
  - `/auth/error` - Error page for failed auth

### ✅ User Profiles (Complete)

- **Profile Page** (`/profile`): View/edit name, headline, bio, location, skills
- **Profile API** (`/api/user/profile`): GET/PUT for profile management
- **Skills Management**: Comma-separated skills with tag display

### ✅ Dashboard & Navigation

- **Dashboard** (`/dashboard`): Post-login home with session info and quick links
- **Header Component**: Session-aware navigation with user dropdown menu
- **Sign Out**: Available via header dropdown

### ✅ Storage (Optional)

- **S3-Compatible API** (`/api/storage/presign`): Get presigned upload URLs
- **MinIO Support**: Path-style addressing for local development
- **AWS S3**: Production-ready S3 configuration
- **Toggle**: Set `S3_ENABLED=false` to disable

### ✅ API Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/health` | GET | No | Health check + DB connectivity |
| `/api/storage/presign` | POST | No | Get S3 presigned upload URL |
| `/api/user/profile` | GET | Yes | Get user profile details |
| `/api/user/profile` | PUT | Yes | Update user profile |
| `/api/auth/[...nextauth]` | GET/POST | — | Auth.js callback handling |

### ✅ Admin-gated Rollout Systems

- **Contacts Import**: CSV import works immediately, while Google and Outlook become available after OAuth credentials are configured.
- **Video Processing**: Dedicated upload, process, serve, and status endpoints are available for post and media workflows.
- **WebRTC TURN**: Dynamic ICE configuration and TURN credential endpoints are available for more reliable calls behind restrictive networks.

## 🔐 Authentication Flow

### Sign Up

1. User enters name, email, password on `/auth/signup`
2. Form validates (password 8+ chars, match)
3. POST to NextAuth credentials signin
4. Credentials provider:
   - Checks if user exists
   - If new: creates user with hashed password, returns user object
   - If exists: validates password hash, returns user object
5. PUT to `/api/user/profile` to save name to profile
6. Redirect to `/dashboard` on success

### Sign In

1. User enters email, password on `/auth/signin`
2. POST to NextAuth credentials signin with `redirect: false`
3. Credentials provider validates password hash
4. Session created in database (Prisma adapter)
5. Redirect to `/dashboard` or callback URL on success

### Protected Routes

Proxy (`proxy.ts`) checks auth before allowing access to:
- `/dashboard*`
- `/profile*`
- `/settings*`

Unauthenticated requests redirect to `/auth/signin`.

## 🚨 Production Environment Requirements

Auth validation is strict in production mode (`next start`) and the app will return `500` if required values are missing/invalid.

Required values:

- `NEXTAUTH_SECRET` must be set and at least 32 characters.
- `NEXTAUTH_URL` must use `https://` (for example: `https://app.example.com`).

Recommended baseline for production deployment:

```bash
NODE_ENV=production
NEXTAUTH_SECRET="replace-with-32+-char-random-secret"
NEXTAUTH_URL="https://your-domain.com"
```

Local production-like smoke test example:

```bash
NEXTAUTH_SECRET="temp-local-verification-secret-1234567890" \
NEXTAUTH_URL="https://localhost:3069" \
npm run start
```

Then validate:

- `/` returns `200`
- `/api/health` returns `{"status":"ok"...}`
- `/feed` redirects to `/auth/signin` for anonymous users
- `/api/socketio?EIO=4&transport=polling` returns `200`

## 📝 Database Schema

Key models:

```prisma
model User {
  id          String    @id @default(cuid())
  email       String    @unique
  name        String?
  image       String?
  passwordHash String?
  emailVerified DateTime?
  
  accounts  Account[]
  sessions  Session[]
  profile   Profile?
  posts     Post[]
  comments  Comment[]
  reactions Reaction[]
  # ... more relations
}

model Profile {
  id        String    @id @default(cuid())
  userId    String    @db.Uuid @unique
  headline  String?
  bio       String?
  location  String?
  skills    String?   // comma-separated
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Account {  // Auth.js adapter
  id        String
  userId    String    @db.Uuid
  provider  String
  # ... OAuth fields
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([provider, providerAccountId])
}

model Session {  // Auth.js adapter
  id        String    @id @default(cuid())
  sessionToken String @unique
  userId    String    @db.Uuid
  expires   DateTime
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

## 🧪 Testing the System

### Manual Testing Checklist

#### 1. **Sign Up Flow**

```bash
# Visit: http://localhost:3000/auth/signup
# Form Test:
- Enter: name="John Doe", email="john@example.com", password="SecurePass123"
- Verify: Form validates (password must be 8+ chars)
- Submit & expect: Redirect to /dashboard
- Check: User created in DB with hashed password
  psql -c "SELECT id, email, name FROM \"User\" WHERE email='john@example.com';"
  psql -c "SELECT * FROM \"Profile\" WHERE id IN (SELECT \"profileId\" FROM \"User\" WHERE email='john@example.com');"
```

#### 2. **Sign In Flow**

```bash
# Visit: http://localhost:3000/auth/signin
# Test 1: Correct credentials
- Email: john@example.com, Password: SecurePass123
- Expect: Redirect to /dashboard, session created
- Check: Browser cookies contain session token
  psql -c "SELECT * FROM \"Session\" WHERE \"userId\"=(SELECT id FROM \"User\" WHERE email='john@example.com');"

# Test 2: Wrong password
- Email: john@example.com, Password: WrongPassword
- Expect: Error message "Invalid credentials"

# Test 3: Non-existent email (auto-create)
- Email: newuser@example.com, Password: NewPass123
- Expect: New user created, redirect to /dashboard
```

#### 3. **Profile Management**

```bash
# After signing in, visit: http://localhost:3000/profile
# Test 1: View profile
- Should display user name, placeholder for headline/bio/location/skills
- Edit button available

# Test 2: Edit profile
- Click Edit Mode
- Update: headline="Senior Software Engineer", bio="Passionate about building...", location="San Francisco, CA", skills="Node.js,React,PostgreSQL"
- Click Save
- Verify: Fields updated in /api/user/profile GET response

# Test 3: Skills display
- Skills should display as comma-separated tag list
- Update skills to "Python, Go, TypeScript"
- Verify: Tags render correctly
```

#### 4. **Protected Routes**

```bash
# Test 1: Access protected page while logged out
- Sign out (click header dropdown → Sign Out)
- Visit: http://localhost:3000/dashboard
- Expect: Redirect to /auth/signin

# Test 2: Access protected page after signin
- Sign in again
- Visit: http://localhost:3000/dashboard
- Expect: Dashboard page displays with user info

# Test 3: Other protected routes
- Try: /profile, /settings
- Expect: All redirect to /auth/signin if logged out
```

#### 5. **Session Persistence**

```bash
# Test: Sessions persist across browser restarts
- Sign in
- Note session token in DevTools → Application → Cookies
- Close and reopen browser
- Visit: http://localhost:3000/dashboard
- Expect: Still logged in (middleware retrieves session from DB)

# Check: Session validity
- Query DB for session: psql -c "SELECT * FROM \"Session\" WHERE \"userId\"='<user-id>';"
- Verify: expires time is in the future
```

#### 6. **Header Component**

```bash
# Test 1: Logged out state
- Visit home page without signing in
- Expect: Header shows "Sign In" and "Sign Up" links

# Test 2: Logged in state
- Sign in
- Expect: Header shows user name + avatar with initials
- Click avatar dropdown
- Expect: Menu with "Profile", "Settings", "Sign Out"

# Test 3: Sign out
- Click "Sign Out" from dropdown
- Expect: Redirect to home page
- Expect: Session deleted from DB
  psql -c "SELECT COUNT(*) FROM \"Session\" WHERE \"userId\"='<user-id>';"
```

#### 7. **API Testing**

```bash
# Test 1: Health check (no auth required)
curl http://localhost:3000/api/health
# Expect: { "status": "ok", "database": "connected" }

# Test 2: Profile API (auth required)
# First, sign in and get session cookie, then:
curl -H "Cookie: authjs.session-token=<token>" \
  http://localhost:3000/api/user/profile
# Expect: User + Profile data

# Test 3: Update profile
curl -X PUT \
  -H "Cookie: authjs.session-token=<token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","headline":"Product Manager"}' \
  http://localhost:3000/api/user/profile
# Expect: Updated profile returned
```

#### 8. **S3 Storage (if enabled)**

```bash
# Test: Presigned upload (S3_ENABLED=true)
curl -X POST http://localhost:3000/api/storage/presign \
  -H "Content-Type: application/json" \
  -d '{"filename":"profile.jpg","contentType":"image/jpeg"}'
# Expect:
# {
#   "url": "http://localhost:9000/linkedin-clone",
#   "fields": { "key": "...", "policy": "...", "signature": "..." },
#   "bucket": "linkedin-clone",
#   "expiresIn": 3600,
#   "maxSize": 10485760
# }
```

### Automated Testing (Recommended)

```bash
# Type check
npm run build

# Lint check
npm run lint

# Messaging API smoke test (auth + archive/mute/reactions + legacy parity)
npm run smoke:messaging

# CI-safe readonly smoke test (no archive/mute/reaction writes)
npm run smoke:messaging:readonly

# Both should pass with no errors
```

`smoke:messaging` supports optional overrides:

- `BASE_URL` (default: `http://127.0.0.1:3069`)
- `SMOKE_EMAIL` (default: `smoke.messaging.a@example.com`)
- `SMOKE_PASSWORD` (default: `SmokePass123A`)
- `SMOKE_MODE` (`full` default, or `readonly` for non-mutating checks)

Example:

```bash
BASE_URL=http://localhost:3069 \
SMOKE_EMAIL=qa.user@example.com \
SMOKE_PASSWORD='StrongPass123!' \
npm run smoke:messaging
```

Readonly example:

```bash
SMOKE_MODE=readonly npm run smoke:messaging
```

Troubleshooting:

- Ensure the app is running first: `npm run dev` (smoke test defaults to `http://127.0.0.1:3069`).
- If login fails, verify the account exists or use credentials that can auto-signup via `/auth/signin`.
- If conversation/message lookup fails, create at least one direct conversation with one message for the smoke user.
- If your app runs on a different port/host, set `BASE_URL` explicitly.

## 📦 Build & Deployment

### Development

```bash
npm run dev  # Starts on http://localhost:3000
```

### Production Build

```bash
npm run build
npm start
```

### Deployment (Vercel)

```bash
# Ensure all env vars are set in Vercel dashboard
# Then deploy:
git push  # Vercel auto-deploys
```

**Required Env Vars for Production:**
- `DATABASE_URL`
- `AUTH_SECRET` (generate with `npx auth secret`)
- `S3_*` (if S3_ENABLED=true)

## 🔄 Next Steps

### Short Term (Post-Testing)

- [ ] OAuth providers (GitHub, Google, LinkedIn)
- [ ] Email verification flow
- [ ] Password reset/change functionality
- [ ] Two-factor authentication
- [ ] Rate limiting on auth endpoints

### Medium Term

- [ ] Feed (posts, comments, reactions)
- [ ] Direct messaging
- [ ] Jobs listings & applications
- [ ] Connection requests
- [ ] Notifications

### Long Term

- [ ] Learning content (courses, articles)
- [ ] Groups & events
- [ ] Analytics & insights
- [ ] Sales Navigator features
- [ ] Mobile app (Flutter)

## 📚 Project Structure

```
linkedin-web/
├── app/
│   ├── page.tsx              # Home page
│   ├── layout.tsx            # Root layout with SessionProvider
│   ├── api/
│   │   ├── auth/             # NextAuth callback route
│   │   ├── health/           # Health check endpoint
│   │   ├── storage/          # S3 presign endpoint
│   │   └── user/profile/     # Profile GET/PUT endpoints
│   ├── auth/                 # Auth pages
│   │   ├── signin/page.tsx
│   │   ├── signup/page.tsx
│   │   └── error/page.tsx
│   ├── components/
│   │   └── Header.tsx        # Navigation header
│   ├── dashboard/page.tsx    # Home after login
│   ├── profile/page.tsx      # Profile management
│   └── settings/page.tsx     # Settings & preferences
├── auth.ts                   # NextAuth config
├── proxy.ts                  # Route protection
├── lib/
│   ├── db.ts                 # Prisma client
│   ├── config/               # Storage config helpers
│   └── hooks/
│       └── useAuth.ts        # Auth hook
├── prisma/
│   ├── schema.prisma         # Database schema
│   └── migrations/           # DB migrations
├── public/                   # Static assets
├── package.json
├── next.config.ts
└── README.md
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16.1.4, React 19.2.3, TypeScript 5, Tailwind CSS 4 |
| **Backend** | Next.js API Routes, Node.js |
| **Database** | PostgreSQL, Prisma v6 ORM |
| **Authentication** | Auth.js v5, Prisma adapter, bcryptjs |
| **Storage** | AWS SDK v3 S3, MinIO-compatible |
| **Validation** | Zod |
| **Linting** | ESLint 9 |

## 📖 Useful Links

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Auth.js Docs](https://authjs.dev)
- [PostgreSQL Docs](https://www.postgresql.org/docs)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Run `npm run lint` and `npm run build` (should pass)
5. Submit a pull request

## 📄 License

MIT

---

**Last Updated**: 2026-01-15  
**Status**: ✅ Production Ready (Auth & Profiles Complete)
# mxlinkin
