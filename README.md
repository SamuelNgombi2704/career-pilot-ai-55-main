<div align="center">
  <img src="public/careeros-logo.png" alt="CareerOS logo" width="112" />
  <h1>CareerOS</h1>
  <p><strong>One private workspace to analyse jobs, build truthful applications and run your career search.</strong></p>
  <p>
    <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=081A24" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
    <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack-Start-FF4154?logo=reactquery&logoColor=white" />
    <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E?logo=supabase&logoColor=white" />
    <img alt="AI providers" src="https://img.shields.io/badge/AI-Ollama%20%7C%20OpenAI-6C63FF" />
    <img alt="Release" src="https://img.shields.io/badge/release-v1.0.0-00A88A" />
  </p>
</div>

![CareerOS dashboard with demo data](docs/screenshots/careeros-dashboard.png)

CareerOS replaces the scattered spreadsheet, prompt library, resume folder, follow-up calendar and outreach tracker with one coherent full-stack product. It turns a reusable **Master Profile** into offer-specific applications while keeping every factual claim grounded in the candidate's real experience.

It can run locally with **Supabase + Ollama**, or use hosted Supabase, the **OpenAI Responses API** and a production SMTP provider.

> **Truth before keyword stuffing.** CareerOS never intentionally invents an employer, qualification, date, technology or achievement. Unsupported requirements remain visible as gaps instead of being disguised as experience.

## Why CareerOS

A serious job search creates operational work: reading long descriptions, comparing requirements, tailoring documents, tracking deadlines, preparing interviews and following up without losing context. CareerOS turns that work into a repeatable pipeline.

- One source of truth for experience, education, projects and skills
- Job analysis and matching before deciding whether to apply
- ATS targeting that distinguishes proven skills from developing skills
- Application documents derived from evidence, not fabricated claims
- A career CRM for statuses, reminders, interviews and outcomes
- Local AI support for privacy-conscious, API-credit-free development

## Product tour

### Analyse and rank opportunities

![CareerOS offer analysis workspace with demo data](docs/screenshots/careeros-offers.png)

Import a complete job description from text, a source URL or the CareerOS browser extension. The analysis extracts the company, title, location, seniority, responsibilities, required and optional skills, technologies, languages and degree expectations. CareerOS then compares the offer with the Master Profile and produces a match score with detailed gaps.

### Run the application pipeline

![CareerOS application Kanban with demo data](docs/screenshots/careeros-applications.png)

Each selected opportunity becomes an application. The Kanban follows it from **To prepare** to **Ready**, **Sent**, **HR interview**, **Technical interview**, **Offer**, **Accepted** or **Rejected**. Follow-up dates, notes and interviews remain attached to the same record.

_The screenshots use fictional demo companies and records. The layout and feature set reflect the current Codex-built application._

## What the application includes

| Workspace                 | What it does                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Master Profile**        | Stores identity, summary, experience, education, projects, skills, certifications and languages as the single source of truth.                   |
| **Document import**       | Extracts structured career information from existing documents before review and saving.                                                         |
| **Offers**                | Imports job descriptions, extracts requirements, scores compatibility and surfaces missing skills.                                               |
| **Targeted resumes**      | Generates evidence-based, offer-specific CV versions with conservative, balanced or aggressive ATS targeting.                                    |
| **ATS review**            | Compares keyword coverage before and after targeting, flags formatting/readability issues and separates supported, developing and missing terms. |
| **Resume export**         | Produces editable DOCX and print-ready PDF outputs with layout controls.                                                                         |
| **Cover letters**         | Writes grounded letters from the profile and offer, without inventing company facts or candidate experience.                                     |
| **Career CRM**            | Tracks applications in a Kanban, schedules follow-ups, stores notes and exports interview events to calendar apps.                               |
| **Interview preparation** | Generates offer-specific questions, preparation plans and recruiter-style feedback.                                                              |
| **Outreach campaigns**    | Imports recipients from CSV, personalises messages, attaches files, sends controlled batches and records replies or suppression.                 |
| **Analytics & coach**     | Measures applications, scores, responses and skills gaps, then turns the history into practical next actions.                                    |
| **AI usage**              | Keeps a generation history and transparent credit consumption for auditable use.                                                                 |
| **Browser extension**     | Captures job descriptions from LinkedIn, Welcome to the Jungle and Indeed without storing site credentials.                                      |

## How it works

```mermaid
flowchart LR
    A[Master Profile<br/>source of truth] --> B[Import a job offer]
    B --> C[AI extraction<br/>skills · stack · responsibilities]
    C --> D[Fit analysis<br/>score · evidence · gaps]
    D --> E[Targeted CV<br/>and cover letter]
    E --> F[Application Kanban]
    F --> G[Follow-ups<br/>interview prep · outcomes]
    G --> H[Analytics<br/>and career coach]
    H -. feedback .-> A
```

1. Complete or import the **Master Profile**.
2. Add a complete offer from text, a URL or the browser extension.
3. Review the extracted requirements, compatibility score and missing skills.
4. Choose an ATS strategy and generate a truthful CV and cover letter.
5. Export the documents and move the application through the pipeline.
6. Plan follow-ups and interviews, then learn from the resulting analytics.

External sends always remain an explicit user action.

## Architecture

```mermaid
flowchart TB
    Browser[React 19 client<br/>TanStack Router + Query]
    Server[TanStack Start / Nitro<br/>server functions]
    Extension[Chrome / Edge extension]
    Supabase[(Supabase<br/>Auth · PostgreSQL · Storage · RLS)]
    AI{AI provider}
    Ollama[Ollama<br/>local models]
    OpenAI[OpenAI<br/>Responses API]
    Mail[SMTP provider<br/>or local Mailpit]

    Extension -->|job payload| Browser
    Browser --> Server
    Browser --> Supabase
    Server --> Supabase
    Server --> AI
    AI --> Ollama
    AI --> OpenAI
    Server --> Mail
```

### Technology stack

| Layer              | Technology                                             |
| ------------------ | ------------------------------------------------------ |
| Front end          | React 19, TypeScript, TanStack Router, TanStack Query  |
| Full-stack runtime | TanStack Start, Vite 8, Nitro                          |
| UI                 | Tailwind CSS 4, Radix UI, Lucide, Recharts             |
| Data & identity    | Supabase Auth, PostgreSQL, Storage, row-level security |
| AI                 | Ollama-compatible API or OpenAI Responses API          |
| Documents          | React PDF, DOCX, PDF.js                                |
| Email              | Nodemailer, SMTP, Mailpit in local development         |
| Validation         | Zod, TypeScript, ESLint, Prettier                      |

## Quick start

### Prerequisites

- Node.js **22.13+**
- Docker Desktop or another Docker-compatible runtime
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
- [Ollama](https://ollama.com/) for the default local AI setup

### 1. Clone and install

```bash
git clone https://github.com/SamuelNgombi2704/career-pilot-ai-55-main.git
cd career-pilot-ai-55-main
npm install
cp .env.example .env.local
```

### 2. Start the local services

```bash
npx supabase start
ollama pull qwen3:8b
ollama pull qwen3:1.7b
```

Use the local API URL and anon/publishable key reported by `npx supabase status` in `.env.local`:

```env
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=your_local_anon_or_publishable_key

AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
OLLAMA_MODEL=qwen3:8b
OLLAMA_FAST_MODEL=qwen3:1.7b
```

The smaller model handles fast extraction. The 8B model handles higher-quality writing and analysis.

### 3. Start CareerOS

```bash
npm run dev
```

| Service         | Local URL                |
| --------------- | ------------------------ |
| CareerOS        | <http://127.0.0.1:3000>  |
| Supabase Studio | <http://127.0.0.1:54323> |
| Mailpit inbox   | <http://127.0.0.1:54324> |
| Supabase SMTP   | `127.0.0.1:54325`        |

## Configuration

### Hosted Supabase

For a hosted project, replace the local values in `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

Apply the SQL files in `supabase/migrations` in chronological order, or use the Supabase CLI workflow for your linked project.

All user-owned tables and campaign attachments are protected by row-level security. Never expose a Supabase service-role key through a `VITE_` variable or browser code.

### Google OAuth

Create a Google OAuth Web client with this authorised redirect URI:

```text
http://127.0.0.1:54321/auth/v1/callback
```

Store the credentials in an ignored root `.env` file, then restart Supabase:

```env
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET=
```

Email/password authentication works without Google OAuth.

### OpenAI instead of Ollama

Keep secret AI keys server-side. They must never use the `VITE_` prefix.

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=your_supported_model
```

See [OPENAI_SETUP.md](OPENAI_SETUP.md) for the provider-specific notes.

### Campaign email

Local development is captured by Supabase Mailpit. For production, configure any standards-compliant SMTP provider:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_MAX_CONNECTIONS=3
SMTP_RATE_LIMIT=10
PREMIUM_DEV_MODE=false
```

Campaign access is checked server-side against `profiles.plan`. `PREMIUM_DEV_MODE=true` is a local-only override and is ignored in production.

Before external outreach, verify recipient relevance, provider limits, sender-domain authentication, unsubscribe handling and the laws applicable to the sender and recipients.

## Browser extension

The unpacked Chrome/Edge extension is in [`browser-extension`](browser-extension).

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked** and choose the `browser-extension` directory.
4. Open a supported job page on LinkedIn, Welcome to the Jungle or Indeed.
5. Use the extension to copy the CareerOS payload and open the Offers workspace.
6. Select **Importer depuis l'extension**, review the extracted text and run the normal analysis.

The extension does not store the user's credentials for those job platforms.

## Database migrations

Schema history lives in `supabase/migrations`.

```bash
npx supabase migration up
```

When a migration changes generated database types, refresh `src/integrations/supabase/types.ts` before committing application code that depends on the new schema.

## Development commands

| Command            | Purpose                                       |
| ------------------ | --------------------------------------------- |
| `npm run dev`      | Start the Vite development server             |
| `npm run build`    | Build the client, SSR bundle and Nitro server |
| `npm run preview`  | Preview the production build                  |
| `npm run lint`     | Run ESLint across the repository              |
| `npm run format`   | Format supported files with Prettier          |
| `npx tsc --noEmit` | Run a TypeScript-only validation pass         |

Recommended pre-commit checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Project structure

```text
browser-extension/             LinkedIn, WTTJ and Indeed offer capture
docs/screenshots/              Product visuals used in this README
public/                        Brand and static assets
src/components/                Shared UI, forms and document renderers
src/integrations/supabase/     Typed Supabase client and database types
src/lib/                       AI, ATS, documents, outreach and domain logic
src/routes/                    TanStack Start pages and server-backed workflows
supabase/migrations/           PostgreSQL schema history and RLS policies
supabase/config.toml           Local Supabase, Auth and Mailpit configuration
```

## Security and responsible use

- Generated career content is constrained to the stored profile and linked source documents.
- The UI surfaces unsupported keywords instead of silently converting them into experience.
- Supabase row-level security isolates user-owned records and storage objects.
- AI and SMTP secrets are server-only; public browser variables use the `VITE_` prefix.
- The user remains responsible for reviewing every document, recipient and external send.
- Do not use outreach features for scraping, unsolicited bulk spam or platform-policy evasion.

## Troubleshooting

<details>
<summary><strong>CareerOS reports missing Supabase variables</strong></summary>

Check that `.env.local` contains `VITE_SUPABASE_URL` plus either `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY`. Restart `npm run dev` after editing environment files.

</details>

<details>
<summary><strong>Ollama cannot be reached</strong></summary>

Confirm that Ollama is running and that `OLLAMA_BASE_URL` points to `http://127.0.0.1:11434/v1`. Then verify the models with `ollama list`.

</details>

<details>
<summary><strong>Google sign-in returns to the wrong page</strong></summary>

Verify the Google OAuth redirect URI, `site_url` and `additional_redirect_urls` in `supabase/config.toml`, then restart the local Supabase stack.

</details>

<details>
<summary><strong>Development email is not visible</strong></summary>

Open Mailpit at <http://127.0.0.1:54324> and make sure the SMTP configuration uses port `54325`, not the Mailpit web port.

</details>

<details>
<summary><strong>The UI and database schema are out of sync</strong></summary>

Run `npx supabase migration up`, regenerate database types when required, restart the development server and repeat the type check.

</details>

## Release

CareerOS is currently at **v1.0.0**. See [CHANGELOG.md](CHANGELOG.md) for release notes and implementation history.

Built by [Samuel Ngombi](https://github.com/SamuelNgombi2704) as a full-stack Data + AI engineering project.
