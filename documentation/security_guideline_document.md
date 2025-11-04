# Security Guidelines for `auth-system-starter`

This document outlines actionable security best practices and design principles tailored to the **`auth-system-starter`** repository. It ensures a robust, end-to-end security posture covering authentication, input validation, data protection, infrastructure hardening, and more.

---

## 1. Security by Design

- **Embed Security Early**: Integrate threat modeling while extending this starter (e.g., password reset flow).
- **Least Privilege**: Grant database users only necessary rights (SELECT, INSERT, UPDATE on auth tables).
- **Defense in Depth**: Leverage multiple controls (input validation, authentication checks, secure headers) so that if one control fails, others still protect the system.

## 2. Authentication & Access Control

### 2.1 Robust Authentication
- Use the built-in Better Auth library for registration/login.
- Ensure **bcrypt** or **Argon2** with unique salts is used for all password hashing (Better Auth defaults are secure).  

### 2.2 Session Management
- **Secure Session Cookies**: Set `HttpOnly`, `Secure`, `SameSite=Strict`.  
- **Timeouts**: Enforce both idle and absolute session expiry.  
- **Invalidate on Logout** and rotate session identifiers upon privilege changes.

### 2.3 Role-Based Access Control (RBAC)
- Extend the user schema with a `role` field (e.g., `user`, `admin`).  
- Perform server-side role checks on every protected API route and server component (e.g., dashboard).

### 2.4 Multi-Factor Authentication (Optional)
- Plan for MFA integration (e.g., one-time codes) for sensitive accounts or admin workflows.

## 3. Input Handling & Output Encoding

### 3.1 Client- & Server-Side Validation
- Use **Zod** for schema definitions in `/lib/validators.ts`.  
- Apply validation on both front-end forms and Next.js API routes.  

### 3.2 Prevent Injection Attacks
- Use Drizzle ORM’s parameterized queries to prevent SQL injection.  
- Sanitize any direct string inputs used in templates or logs.

### 3.3 Mitigate XSS
- Context-aware escaping of user data in React markup (React does this by default).  
- Implement a strict **Content Security Policy** (CSP) in Next.js (`next.config.js` or custom server).  

### 3.4 Secure Redirects
- Allow-list valid post-login or post-reset URLs. Reject unrecognized or absolute URLs.

### 3.5 File Uploads (If Applicable)
- Whitelist MIME types, enforce size limits, store outside the web root, scan for malware.

## 4. Data Protection & Privacy

### 4.1 Encryption
- Enforce TLS 1.2+ for all client-server and database connections.  
- At rest: Leverage PostgreSQL’s encryption features or disk-level encryption for sensitive data stores.

### 4.2 Secrets Management
- Do **not** hardcode secrets in code.  
- Use environment variables or secrets managers (e.g., AWS Secrets Manager, HashiCorp Vault) for:
  - `DATABASE_URL`
  - `SESSION_SECRET`
  - SMTP credentials for password-reset emails

### 4.3 Sensitive Data Handling
- Store only hashed reset tokens (e.g., sha256(token)) in the DB to prevent token disclosure.
- Purge expired tokens regularly via a cleanup job.

### 4.4 Logging & Error Messages
- Avoid exposing stack traces or PII in logs or API error responses.  
- Log events such as failed logins, token generations, and password changes with minimal sensitive detail.

## 5. API & Service Security

### 5.1 HTTPS Only
- Redirect all HTTP traffic to HTTPS in deployment (e.g., Vercel enforces HTTPS by default).

### 5.2 Rate Limiting & Throttling
- Apply rate limits on authentication endpoints (login, registration, password-reset request) to mitigate brute-force attempts.

### 5.3 CORS Configuration
- Restrict origins to the production and staging domains only.  
- Disallow wildcard origins for sensitive routes.

### 5.4 Versioning & Least Exposure
- Version API routes (e.g., `/api/v1/auth/...`).
- Return only necessary fields in JSON responses (avoid sending full user object with PII).

## 6. Web Application Security Hygiene

### 6.1 CSRF Protection
- Use anti-CSRF tokens for all state-changing requests (Better Auth may offer built-in support).  

### 6.2 Security Headers
- Implement the following via Next.js’s `Header` API or a custom server:
  - `Content-Security-Policy`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`
  - `Referrer-Policy: strict-origin-when-cross-origin`

### 6.3 Subresource Integrity
- When importing external scripts or styles, specify SRI hashes.

### 6.4 Client-Side Storage
- Avoid storing tokens in `localStorage`; rely on secure, HttpOnly cookies instead.

## 7. Infrastructure & Configuration Management

- **Harden OS & Containers**: Disable unnecessary services, run minimal containers (distroless or alpine).  
- **Change Defaults**: Ensure default database credentials are replaced in Docker Compose.  
- **Network Segmentation**: Expose only ports 80/443 publicly; internal DB port restricted to the application network.  
- **TLS Configuration**: Use strong cipher suites (e.g., ECDHE) and disable deprecated protocols.
- **Disable Debug in Production**: Set `NODE_ENV=production`, remove debugging endpoints, and hide Next.js error overlays.

## 8. Dependency Management

- Use lockfiles (`package-lock.json`) to pin versions.  
- Regularly run an SCA tool (e.g., `npm audit`, Dependabot) to detect CVEs in dependencies.  
- Limit dependencies to essentials (e.g., Next.js, React, Drizzle, Zod) to minimize attack surface.

## 9. Password Reset Flow: Security Checklist

1. **Token Generation**: Use a cryptographically secure random generator (e.g., `crypto.randomBytes`) for reset tokens.
2. **Token Storage**: Store only the hashed token and an expiry timestamp in a new `password_reset_tokens` table.
3. **Email Delivery**: Use a reputable SMTP provider with TLS. Embed only the raw token in the URL (no user IDs).
4. **Token Validation**: In `/api/auth/reset-password`, compare the hashed request token to the stored hash, check expiry, then allow password change.
5. **Single-Use**: Immediately mark tokens used or delete them after a successful reset.
6. **Rate-Limit**: Limit reset requests per email address per hour to prevent enumeration.

## 10. Continuous Improvement & Monitoring

- **Audit Logs**: Capture and review authentication events, reset requests, and errors.  
- **Penetration Testing**: Schedule regular security assessments—especially after major feature additions.  
- **Automated Tests**: Implement unit and integration tests for validation schemas and API error conditions.  
- **Security Reviews**: Conduct peer reviews on all auth-related pull requests.

---

By following these guidelines, developers extending **`auth-system-starter`** will build a secure, maintainable, and resilient authentication system that adheres to industry best practices and compliance requirements.