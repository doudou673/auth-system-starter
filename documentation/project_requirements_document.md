# Project Requirements Document (PRD)

## 1. Project Overview

The **auth-system-starter** is a full-stack boilerplate built on Next.js that jump-starts the creation of modern web applications requiring secure user authentication. Out of the box, it offers user registration, login, session management, and a protected dashboard. You’ll extend it to add a token-based password reset flow, custom form validations, and robust error handling, all while following best practices for security, scalability, and maintainability.

We’re building this to eliminate repetitive setup work and to guarantee a secure foundation for any app that needs users to sign up, log in, and recover forgotten passwords. Our key success criteria are:

• A fully working registration, login, and password reset flow.  
• Strong client- and server-side validation with clear error messages.  
• Secure session handling and password storage.  
• Clean, type-safe interactions with the database.  

## 2. In-Scope vs. Out-of-Scope

**In-Scope (v1):**
• User registration and login  
• Protected dashboard page (accessible only after login)  
• Password reset flow: request-reset page, email token generation, reset-password page with token validation  
• Database schema extension for reset tokens (Drizzle ORM + PostgreSQL)  
• Email sending for password reset links (via SMTP or a transactional email service)  
• Client-side validation (using Zod) and server-side validation in API routes  
• Centralized error handling with structured JSON responses  
• Docker Compose setup for local dev environment  
• Code quality tooling (ESLint, Prettier)  

**Out-of-Scope (will be considered later):**
• OAuth/social logins (Google, GitHub, etc.)  
• Two-Factor Authentication (2FA)  
• Role-based access control (RBAC) beyond “authenticated vs. unauthenticated”  
• Email verification at sign-up  
• CI/CD pipelines or deployment scripts  
• Advanced analytics, logging, or monitoring integrations  

## 3. User Flow

When a new visitor lands on the site, they’ll see “Sign In” and “Sign Up” links in the header. Clicking “Sign Up” takes them to a registration form built with client-side Zod validation. After filling in email and password, they submit the form. The Next.js API route checks the data server-side, creates the user in PostgreSQL via Drizzle ORM, sets up a session (using Better Auth), and redirects them to the protected dashboard.

If an existing user forgets their password, they click “Forgot Password” on the sign-in page. They enter their email, which posts to an API endpoint that generates a secure, single-use token stored in the database with an expiration timestamp. The user receives an email link like `/reset-password/<token>`. They open that link, see a “Reset Password” form, choose a new password (validated by Zod), and submit. The API verifies the token, updates the password (hashing it), deletes or invalidates the token, then logs them in and redirects to the dashboard.

## 4. Core Features

• **Registration & Login:** Secure forms, client-side and server-side validation, password hashing, session creation.  
• **Session Management:** Persistent sessions with secure cookies or tokens, automatic redirect to sign-in if unauthenticated.  
• **Password Reset Flow:**  
  – Request-reset endpoint (generate & store token, send email)  
  – Reset-password endpoint (validate token, update password)  
  – UI pages: `/forgot-password` and `/reset-password/[token]`  
• **Database Integration:** PostgreSQL schema for users and password_reset_tokens, type-safe queries via Drizzle ORM.  
• **Validation & Error Handling:** Zod validation schemas shared between client and server, structured JSON error responses, friendly UI messages.  
• **UI Components:** Reusable, accessible form inputs and buttons from shadcn/ui plus Tailwind CSS for styling.  
• **Dev Tooling & Environment:** Docker Compose setup, ESLint, Prettier, environment variables for secrets (DB URL, email creds).  

## 5. Tech Stack & Tools

• **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui.  
• **Backend:** Next.js API Routes, Better Auth for session management, Zod for validation.  
• **Database:** PostgreSQL + Drizzle ORM (type-safe).  
• **Email Service:** NodeMailer or transactional email provider (config via `.env`).  
• **Containerization:** Docker & Docker Compose for local development.  
• **Code Quality:** ESLint, Prettier.  
• **Node.js Version:** >=18 LTS.  

## 6. Non-Functional Requirements

• **Performance:** API responses in <300 ms; page load time <1 s on a standard broadband connection.  
• **Security:**  
  – Passwords hashed (bcrypt/argon2).  
  – Tokens stored hashed and expire (e.g., 1 hour).  
  – HTTPS enforced in production.  
  – Follow OWASP Top 10 best practices.  
• **Usability:** Accessible form elements (ARIA attributes), mobile-responsive layout, clear error messages.  
• **Compliance:** GDPR-friendly (minimal PII storage), secure environment variable handling.  

## 7. Constraints & Assumptions

• **Node.js & Next.js:** App runs on Next.js App Router.  
• **Database Availability:** PostgreSQL instance reachable in dev and prod.  
• **Email Service:** Valid SMTP or API key configured via `.env`.  
• **Env Vars:** All secrets (DB URL, session secret, email creds) provided at runtime.  
• **Token Security:** Crypto module available for secure random token generation.  

## 8. Known Issues & Potential Pitfalls

• **Email Deliverability:** Risk of password reset emails landing in spam.  
  – Mitigation: Use reputable email provider, set up SPF/DKIM.  
• **Token Race Conditions:** Simultaneous reset requests generating multiple tokens.  
  – Mitigation: Invalidate older tokens upon new request or limit one outstanding token per user.  
• **Database Migrations:** Schema changes need safe migrations.  
  – Mitigation: Use migration tooling (e.g., Drizzle Migrations) and test in staging.  
• **Time Drift & Expiration:** Server and DB clocks out of sync may invalidate tokens prematurely.  
  – Mitigation: Rely on a single time source (e.g., NTP-synced server).  
• **Error Handling Consistency:** Inconsistent error codes or messages.  
  – Mitigation: Centralize error response format in a helper utility.

---

This document provides a clear blueprint for building and extending the auth-system-starter. It covers the “what,” “why,” and “how” so that subsequent technical guides (Tech Stack Docs, Frontend and Backend Specs, File Structure, etc.) can be created without ambiguity.