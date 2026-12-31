# Security Hardening Documentation

## Overview
This document outlines the comprehensive security measures implemented in the LinkedIn Clone application to protect against common vulnerabilities and ensure data privacy.

## Security Features Implemented

### 1. Authentication & Authorization ✅

#### JWT Security
- **File**: `lib/jwt.ts`, `lib/auth-security.ts`
- **Features**:
  - JWT tokens with 30-day expiration
  - Refresh tokens with 90-day expiration
  - Session validation with user status checks
  - Automatic token rotation support
  - Session revocation capability

#### Password Security
- **Requirements**:
  - Minimum 8 characters
  - Must contain: uppercase, lowercase, number, special character
  - Maximum 128 characters to prevent DoS
  - bcrypt hashing with 12 salt rounds (increased from default 10)
  - Common password detection

#### Two-Factor Authentication (2FA)
- TOTP-based 2FA using speakeasy
- QR code generation for authenticator apps
- Backup codes for account recovery
- SMS 2FA support via Twilio (optional)

#### Account Security
- **Brute Force Protection**: 10 failed attempts = 30-minute lockout
- **Session Security**: Absolute timeout of 30 days
- **Device Tracking**: Log login devices and locations
- **Suspicious Activity Detection**: Automated flagging and alerts

### 2. Rate Limiting ✅

#### Implementation
- **File**: `lib/rate-limit.ts`, `lib/security-middleware.ts`
- **Technology**: rate-limiter-flexible with Redis backend
- **Fallback**: Memory-based rate limiting if Redis unavailable

#### Tier-Based Limits (per minute)
- **FREE**: 60 requests
- **PREMIUM**: 300 requests  
- **BUSINESS**: 600 requests
- **SALES_NAVIGATOR**: 1000 requests
- **RECRUITER_LITE**: 1000 requests

#### Response Headers
```
X-RateLimit-Remaining: <count>
X-RateLimit-Reset: <timestamp>
Retry-After: <seconds>
```

### 3. Input Validation & Sanitization ✅

#### XSS Prevention
- **File**: `lib/input-validation.ts`
- **Methods**:
  - HTML entity encoding
  - Script tag detection and removal
  - Event handler detection
  - iframe/object/embed blocking

#### SQL Injection Prevention
- Prisma ORM with parameterized queries (automatic)
- Pattern detection for SQL keywords
- Additional validation on raw inputs

#### Validation Schemas (Zod)
```typescript
- userSchema: Email, password, name, bio, headline
- postSchema: Content, image URL, visibility
- commentSchema: Content, post reference
- messageSchema: Content, receiver ID
- searchSchema: Query, type, pagination
- jobSchema: Title, description, location, salary
- fileUploadSchema: Filename, mimetype, size
```

### 4. CSRF Protection ✅

#### NextAuth Integration
- **File**: `auth.ts`
- CSRF tokens automatically managed by NextAuth
- Timing-safe token comparison
- Token rotation on each request

#### Custom CSRF Implementation
- **File**: `lib/security-middleware.ts`
- `generateCsrfToken()`: 32-byte random token
- `validateCsrfToken()`: Constant-time comparison

### 5. Security Headers ✅

#### Next.js Configuration
**File**: `next.config.ts`

```typescript
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()
```

#### Middleware Application
**File**: `middleware.ts`
- Applied to all routes
- HTTPS enforcement in production
- Authentication redirects

### 6. Database Security ✅

#### Row-Level Security
**File**: `lib/database-security.ts`

- **Access Control**: Users can only access:
  - Their own data
  - Public posts/profiles
  - Data from accepted connections
  
- **Soft Deletes**: `deletedAt` timestamp instead of hard delete
- **Data Filtering**: Automatic exclusion of deleted records

#### Data Encryption
```typescript
encryptSensitiveData(data): Encrypts with AES-256-GCM
decryptSensitiveData(encrypted): Decrypts securely
hashData(data): One-way SHA-256 hashing
```

#### Data Masking
```typescript
maskEmail('user@example.com') → 'us***@example.com'
maskPhone('+12345678901') → '****8901'
maskCreditCard('4111111111111111') → '****-****-****-1111'
```

#### Audit Logging
- **All data modifications logged**
- Fields: userId, action, resource, resourceId, timestamp, IP, user agent
- Retention: Configurable (default: 90 days)

### 7. API Security ✅

#### Secure Route Wrapper
**File**: `lib/security-api-wrapper.ts`

```typescript
withSecureRoute(handler, options)
```

**Options**:
- `requireAuth`: Enforce authentication
- `requirePermission`: Check user role/permissions
- `requireResourceOwnership`: Verify user owns resource
- `methods`: Allowed HTTP methods
- `validateOrigin`: CORS validation

**Example**:
```typescript
export const POST = withSecureRoute(
  async (req, context) => { /* handler */ },
  {
    requireAuth: true,
    requirePermission: 'premium',
    methods: ['POST']
  }
)
```

#### Security Middleware Features
1. **Origin Validation**: Check request origin against whitelist
2. **Rate Limiting**: Enforce tier-based limits
3. **Authentication**: Verify session/JWT
4. **Authorization**: Check permissions and ownership
5. **Audit Logging**: Record all API access
6. **Error Handling**: Secure error messages (no data leakage)

### 8. File Upload Security ✅

#### Validation
**File**: `lib/input-validation.ts`

- **Allowed Types**: JPEG, PNG, GIF, WebP, PDF, DOCX, TXT
- **Max Size**: 50MB
- **Filename Sanitization**: Only alphanumeric, dash, underscore, dot, space
- **Image Dimension Validation**: Min/max width/height checks

#### Storage Security
- Files stored in S3 with pre-signed URLs
- No direct file system access
- Malware scanning (recommend ClamAV integration)

### 9. Environment Security ✅

#### Configuration Validation
**File**: `lib/security-env.ts`

**Required Variables** (Production):
```env
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=<min-32-chars>
JWT_SECRET=<min-32-chars>
DATABASE_URL=postgresql://...
ENCRYPTION_KEY=<min-32-chars>
REQUIRE_HTTPS=true
```

**Security Checks**:
- Minimum secret lengths (32+ chars recommended)
- HTTPS enforcement
- Session timeout validation
- Rate limit reasonableness

### 10. GDPR Compliance ✅

#### Data Export
**File**: `lib/database-security.ts`

```typescript
exportUserData(userId): Promise<{
  user, posts, comments, messages, connections
}>
```

#### Right to be Forgotten
```typescript
anonymizeUserData(userId): Promise<void>
```
- Replaces email with `deleted_<uuid>@anonymized.local`
- Sets name to "Deleted User"
- Removes bio, headline, image
- Maintains referential integrity

#### Data Retention
- Audit logs: 90 days
- Deleted content: 30 days soft-delete period
- User data: Immediate anonymization on request

## Security Checklist

### Pre-Deployment
- [ ] All environment variables configured
- [ ] HTTPS enforced
- [ ] JWT secrets > 40 characters
- [ ] Database encryption at rest enabled
- [ ] Redis connection secured (TLS)
- [ ] CORS origins whitelisted
- [ ] Rate limits configured
- [ ] Security headers verified
- [ ] CSP policy reviewed
- [ ] Audit logging enabled

### Post-Deployment
- [ ] SSL certificate valid (A+ rating on SSL Labs)
- [ ] Security headers tested (securityheaders.com)
- [ ] Penetration testing completed
- [ ] Dependency vulnerability scan (npm audit)
- [ ] OWASP Top 10 reviewed
- [ ] Incident response plan documented
- [ ] Security monitoring enabled (Sentry)

## Monitoring & Alerts

### Security Events to Monitor
1. **Failed Login Attempts**: >5 in 15 minutes
2. **Brute Force Attacks**: Multiple IPs targeting same account
3. **Unauthorized Access**: 403/401 responses spike
4. **Rate Limit Violations**: Consistent 429 responses
5. **Data Export Requests**: Unusual volume
6. **Permission Escalation**: Failed admin access attempts
7. **Suspicious Patterns**: SQL injection/XSS attempts

### Alert Configuration (Sentry)
```javascript
// Critical: Immediate notification
- Brute force attacks
- Data breach attempts
- Authentication bypass attempts

// High: Notify within 1 hour
- Repeated rate limit violations
- Failed authorization checks
- Unusual data access patterns

// Medium: Daily digest
- Normal failed logins
- Input validation failures
```

## Incident Response

### 1. Detection
- Automated monitoring alerts
- User reports
- Audit log review

### 2. Containment
```typescript
// Immediately revoke sessions
await revokeUserSessions(userId, 'security_incident')

// Temporarily increase rate limits
await updateRateLimit(userId, { points: 10, duration: 3600 })

// Ban user if necessary
await banUser(userId, reason, duration)
```

### 3. Investigation
- Review audit logs
- Check IP addresses and user agents
- Identify affected resources
- Determine attack vector

### 4. Remediation
- Patch vulnerabilities
- Update security rules
- Notify affected users (if data breach)
- Document incident

### 5. Post-Incident
- Update security policies
- Conduct team review
- Implement additional protections
- Security training

## Testing

### Security Test Coverage
**File**: `__tests__/integration/edge-cases.test.tsx`

- XSS prevention validation
- SQL injection pattern detection
- Rate limiting enforcement
- Permission boundary tests
- Input validation edge cases

### Manual Security Testing
```bash
# Run security audit
npm run audit:security

# Check for known vulnerabilities
npm audit

# Test rate limiting
for i in {1..100}; do curl http://localhost:3000/api/posts; done

# Test HTTPS redirect (production)
curl -I http://your-domain.com
```

## Best Practices

### For Developers
1. **Never commit secrets**: Use `.env` files (gitignored)
2. **Validate all inputs**: Use Zod schemas
3. **Use prepared statements**: Let Prisma handle SQL
4. **Log security events**: Use `createAuditLog()`
5. **Apply least privilege**: Check permissions before data access
6. **Sanitize outputs**: Prevent XSS in rendered content
7. **Use secure route wrapper**: `withSecureRoute()` for all API routes
8. **Test edge cases**: Write tests for security boundaries

### For Operations
1. **Rotate secrets regularly**: Every 90 days
2. **Monitor audit logs**: Review weekly
3. **Update dependencies**: Check monthly for security patches
4. **Backup encryption keys**: Secure off-site storage
5. **Review access controls**: Quarterly audit
6. **Test incident response**: Annual drill

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [NextAuth.js Security](https://next-auth.js.org/configuration/options#security)
- [Prisma Security Best Practices](https://www.prisma.io/docs/guides/database/advanced-database-tasks/sql-injection-prevention)
- [Content Security Policy Reference](https://content-security-policy.com/)

## Support

For security issues or questions:
- **Email**: security@your-domain.com
- **Bug Bounty**: Report at /security/responsible-disclosure
- **Emergency**: On-call security team (PagerDuty)
