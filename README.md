<div align="center">
  <img src="public/careeros-logo.png" alt="CareerOS logo" width="128" />
  <h1>CareerOS</h1>
  <p>Your private workspace for turning a career profile into focused applications.</p>
</div>

CareerOS brings job-offer analysis, tailored resumes, cover letters, application tracking, interview preparation, and outreach campaigns into one full-stack application. It is designed to run locally with Supabase and Ollama, while still supporting hosted Supabase, OpenAI, and production SMTP providers.

## What it does

- Maintains a reusable master career profile
- Extracts structured data from resumes and job descriptions
- Scores job fit and identifies missing skills
- Produces grounded resumes and cover letters with source traceability
- Tracks applications through a Kanban workflow
- Builds interview questions and preparation plans
- Runs premium outreach campaigns with CSV imports, attachments, suppression lists, batched delivery, and reply tracking
- Provides career analytics and AI coaching

AI-generated career documents are constrained to facts stored in the user's profile. CareerOS does not intentionally invent employers, qualifications, dates, or achievements.

## Stack

- React 19 and TypeScript
- TanStack Start, Router, and Query
- Vite 8 and Nitro
- Tailwind CSS 4 and Radix UI
- Supabase Auth, PostgreSQL, Storage, and row-level security
- Ollama or OpenAI Responses API
- Nodemailer with Mailpit for local email testing

## Local setup

### Requirements

- Node.js 22.13 or newer
- Docker Desktop
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Ollama](https://ollama.com/)

### Start the project

```bash
npm install
ollama pull qwen3:8b
ollama pull qwen3:1.7b
npx supabase start
npm run dev
```

Open http://127.0.0.1:3000. Supabase Studio is available at http://127.0.0.1:54323 and captured development email at http://127.0.0.1:54324.

Copy `.env.example` to `.env.local` for application settings. The checked-in example documents every supported variable. Never expose `OPENAI_API_KEY`, SMTP credentials, or the Supabase service-role key through a `VITE_` variable.

## Authentication

Email/password authentication works with local Supabase. Google sign-in requires a Google OAuth Web client with this authorized redirect URI:

```text
http://127.0.0.1:54321/auth/v1/callback
```

Store its credentials in an ignored root `.env` file:

```env
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET=
```

Restart Supabase after changing auth configuration.

## AI providers

Ollama is the default and does not require paid API credits. The 1.7B model handles fast offer extraction; the 8B model handles higher-quality writing.

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
OLLAMA_MODEL=qwen3:8b
OLLAMA_FAST_MODEL=qwen3:1.7b
```

To use OpenAI instead, set `AI_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`.

## Campaign email

Development sends are captured by local Mailpit. Production delivery uses any standards-compliant SMTP provider:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_MAX_CONNECTIONS=3
SMTP_RATE_LIMIT=10
```

Campaign access is checked on the server against `profiles.plan`. `PREMIUM_DEV_MODE=true` is a local-only override and is ignored in production.

Before external outreach, verify recipient relevance, provider limits, sender-domain authentication, unsubscribe handling, and the laws that apply in your jurisdiction.

## Database changes

Migrations live in `supabase/migrations`. Apply pending local migrations with:

```bash
npx supabase migration up
```

All user-owned tables and campaign attachments use Supabase row-level security. Do not bypass those policies from browser code.

## Quality checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Project structure

```text
src/routes/                 Pages and layouts
src/lib/                    Server functions and domain logic
src/components/             Shared UI and document renderers
src/integrations/supabase/  Auth and database clients
supabase/migrations/        PostgreSQL schema history
public/                     Static brand assets
```

## Release

This repository starts at **v1.0.0**. See [CHANGELOG.md](CHANGELOG.md) for release notes.
