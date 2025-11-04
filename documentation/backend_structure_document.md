# Backend Structure Document

## 1. Backend Architecture

Our backend is built on a modern, modular design that emphasizes scalability, maintainability, and performance. Here’s how it’s put together:

- Next.js API Routes
  - We use Next.js to define all our server-side logic under the `/api` folder.
  - This keeps frontend and backend in one codebase, making it easier to share types and configuration.

- Better Auth
  - A lightweight authentication library that manages user sessions, password hashing, and secure cookies.
  - Centralized in `lib/auth.ts` so any part of the application can import and reuse its helpers.

- Drizzle ORM + PostgreSQL
  - A type-safe query builder (Drizzle) talks to our PostgreSQL database.
  - Ensures compile-time checks on database queries, reducing runtime errors.

- Docker & Docker Compose (Development)
  - Containers for the Node.js app and PostgreSQL database ensure everyone on the team has the same setup.
  - Simplifies onboarding and local testing without “it works on my machine” problems.

How this supports our goals:

- Scalability: Each API route is stateless, so we can spin up multiple instances behind a load balancer.
- Maintainability: Clear separation of concerns (auth logic, database access, UI) means changes in one area rarely break another.
- Performance: Drizzle’s type-safe queries and Next.js server components reduce unnecessary data transfer and speed up page loads.

## 2. Database Management

We use PostgreSQL as our primary data store, managed via Drizzle ORM:

- SQL Database: PostgreSQL
- ORM: Drizzle (TypeScript-friendly)

Data practices:

- Migrations & Schema Versioning
  - All schema changes are tracked via code in `db/schema/*`.
  - Enables easy rollbacks and version control of the database structure.

- Connection Pooling
  - Drizzle’s built-in pooling keeps connections healthy under load.

- Environment Variables
  - Database credentials (host, port, user, password, SSL) live in `.env` files and never appear in code.

- Backups & Restore
  - Routine `pg_dump` backups (scheduled via cron or a managed service) ensure we can recover in case of data loss.

## 3. Database Schema

### Human-Readable Table Descriptions

1. **users**
   - Stores registered user accounts.
   - Fields: Unique ID, email, password hash, creation timestamp.

2. **sessions**
   - Tracks active user sessions.
   - Fields: Unique ID, associated user ID, session token, creation and expiration timestamps.

3. **password_reset_tokens**
   - Holds single-use tokens for password resets.
   - Fields: Unique ID, linked user ID, token hash, creation and expiration timestamps.

### PostgreSQL Schema (SQL)
```sql
-- 1. Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Sessions table
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

-- 3. Password Reset Tokens table
CREATE TABLE password_reset_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
```  

## 4. API Design and Endpoints

We follow RESTful conventions under the `/api/auth` namespace. Key endpoints include:

- **POST /api/auth/register**
  - Purpose: Create a new user account.
  - Input: `{ email, password }`.
  - Output: Success message or error details.

- **POST /api/auth/login**
  - Purpose: Validate credentials and start a session.
  - Input: `{ email, password }`.
  - Output: Session token in secure, httpOnly cookie.

- **POST /api/auth/logout**
  - Purpose: Invalidate the current session.
  - Input: Session cookie.
  - Output: Confirmation of logout.

- **POST /api/auth/request-reset**
  - Purpose: Generate a password-reset token and email it to the user.
  - Input: `{ email }`.
  - Output: Message indicating that, if the email exists, a reset link has been sent.

- **POST /api/auth/reset-password**
  - Purpose: Verify the token and update the password.
  - Input: `{ token, newPassword }`.
  - Output: Success or error (expired/invalid token).

Communication flow:

- Frontend forms submit JSON to these endpoints.
- API routes use Better Auth and Drizzle to handle business logic, then return structured JSON responses.

## 5. Hosting Solutions

We recommend deploying to Vercel for simplicity and built-in global scaling:

- **Vercel Platform**
  - Automatic HTTPS and SSL certificates.
  - Built-in CDN for static assets and edge caching.
  - Serverless functions for API routes scale on demand.

- **Local Development**
  - Docker Compose spins up app and database containers.
  - Mimics production environment closely, reducing surprises.

Benefits:

- Reliability: 99.99% uptime SLA, automatic retries.
- Scalability: Serverless functions auto-scale with traffic.
- Cost-Effectiveness: Pay only for usage, free tier covers many small projects.

## 6. Infrastructure Components

- **Load Balancing & Auto Scaling**
  - Handled automatically by Vercel’s serverless function layer.

- **Content Delivery Network (CDN)**
  - Vercel’s edge network serves static assets (JS, CSS, images) close to users.

- **Caching**
  - HTTP caching headers on API responses and static assets reduce load times.
  - Optional: Integrate Redis for session caching or rate-limiting in a self-hosted scenario.

- **Containerization**
  - Docker Compose defines services for the app and database in `docker-compose.yml`.
  - Ensures consistent builds in CI pipelines.

## 7. Security Measures

- **Authentication & Sessions**
  - Better Auth issues secure, httpOnly cookies with session tokens.
  - Session tokens are stored server-side in the `sessions` table.

- **Password Handling**
  - All passwords are salted and hashed (e.g., using bcrypt) before storage.

- **Token Security**
  - Password reset tokens are hashed in the database.
  - Tokens expire after a configurable window (e.g., 1 hour).

- **Environment Variables**
  - Keep secrets (DB credentials, email service API keys, session secret) in `.env`.
  - Never commit these values to source control.

- **HTTPS Everywhere**
  - Enforced by Vercel in production.
  - For local dev, Docker Compose can proxy through a self-signed certificate if needed.

- **Input Validation**
  - Recommend using Zod or a similar library in `lib/validators.ts`.
  - Schemas applied both client-side (instant feedback) and server-side (protect against malformed data).

- **Error Handling**
  - Consistent JSON error responses with appropriate HTTP status codes.
  - Avoid exposing sensitive error details in production.

## 8. Monitoring and Maintenance

- **Logging & Metrics**
  - Vercel provides request logs, function timings, and error rates out of the box.
  - For deeper insight, integrate Sentry or LogRocket in API routes.

- **Health Checks**
  - Simple `/api/health` endpoint can verify database connectivity and return a 200 status.
  - Useful for uptime monitors.

- **Database Migrations**
  - Manage schema changes via Drizzle’s migration scripts.
  - Version control ensures team alignment.

- **Backups & Restore**
  - Schedule nightly `pg_dump` exports.
  - Store backups in a secure, versioned object storage (e.g., AWS S3).

- **Dependency Updates**
  - Use automated tools (e.g., Dependabot) to track and apply security patches.

## 9. Conclusion and Overall Backend Summary

Our backend uses a proven, full-stack starter template (`auth-system-starter`) that brings together Next.js, Better Auth, Drizzle ORM, and PostgreSQL. By following this structure, we achieve:

- **Fast Development**: Most authentication building blocks (login, registration, dashboard protection) are ready out of the box.
- **Security by Default**: Best practices around password hashing, session management, and HTTPS are already in place.
- **Scalability & Reliability**: Serverless endpoints on Vercel, a global CDN, and containerized development ensure we can grow without major rework.
- **Maintainability**: Clear separation of concerns, centralized auth logic, and type-safe database access reduce bugs and simplify future features.

This setup not only meets the immediate need for a secure authentication system with password reset capabilities but also provides a solid foundation for future enhancements such as email verification, role-based access control, social logins, and two-factor authentication.