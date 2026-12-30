# AI Resume Tailor (Rez)

A web app that compares a resume with a job description, shows what matches and what is missing, and uses AI to draft a tailored resume and cover letter from the candidate's own experience.

---

## Problem Statement

Job seekers often apply to multiple jobs, each requiring a customized resume. Manually editing a resume for every application is repetitive, time-consuming, and increases the risk of overlooking important keywords that Applicant Tracking Systems (ATS) use to filter candidates.

AI Resume Tailor gives job seekers specific feedback for each job. It estimates how well a resume fits, lists the key terms that are present or missing, and drafts a tailored resume and cover letter to review and download.

---

## Architecture Overview

The application follows a decoupled Next.js App Router architecture, leveraging client-side document processing, serverless API routes, and external AI services.

```
+-----------------------------------------------------------------------+
|                            Client Layer                               |
|  Next.js 16 (React 19) + Framer Motion + Lightswind + Tailwind CSS   |
+-----------------------------------++----------------------------------+
                                    ||
                                    || Client-side file parsing and PDF/DOCX export
                                    \/
+-----------------------------------------------------------------------+
|                           Application Layer                           |
|      Next.js App Router Server Routes (/api/chat, /api/resumes)       |
+-------------------------+-------------------+-------------------------+
                          |                   |
                          |                   |
                          \/                  \/
+-----------------------------------+  +--------------------------------+
|             AI Layer              |  |         Database Layer         |
|  Vercel AI SDK + Google Gemini    |  |  MongoDB Atlas Driver          |
|  (@ai-sdk/google)                 |  |  Saved Resumes & Usage Limits  |
+-----------------------------------+  +--------------------------------+
```

### Architectural Principles

1. **Client-Side Document Processing**: PDF, DOCX and TXT files are read in the browser, so the file itself is never uploaded. Only the extracted text is sent to the server and on to Google Gemini. PDF and DOCX downloads are also created in the browser.
2. **Unified Component System**: A centralized form component (`TailorResumeCard`) is shared between public landing pages and authenticated user dashboards, providing uniform form validation, upload handling, state synchronization, and modal feedback.
3. **Tiered Access Control**: Guests get a match score and a short preview. Users signed in with Google get the full analysis, keyword checklist, resume rewrite, cover letter and saved history. Every saved record is readable only by its owner.
4. **Lazy Database Connections**: The database connection opens on first use, so builds do not need a database, and a failed connection is retried on the next request.
5. **Checks Outside the AI**: The AI picks the key terms, but plain code decides whether the resume contains them. Numbers in AI drafts that do not appear in the source text are flagged for review.

---

## Technology Stack

### Core Framework & Runtime
- **Next.js 16 (App Router)**: Hybrid SSR/SSG framework utilizing Turbopack for compilation.
- **React 19**: Modern UI rendering engine.
- **TypeScript 5**: Strict compile-time type safety across data contracts, UI components, and API routes.

### AI Integration
- **Vercel AI SDK (`ai`)**: Standardized interface for model invocation and text generation.
- **Google Generative AI Provider (`@ai-sdk/google`)**: Integration with Google Gemini Flash models (`gemini-flash-latest`, `gemini-3.5-flash`).

### UI & Styling
- **Tailwind CSS 4**: Utility-first styling methodology.
- **Lightswind UI**: UI design system components.
- **Framer Motion**: Micro-interactions and transition animations.
- **Lucide React & React Icons**: Vector icon sets.

### Authentication & Storage
- **NextAuth.js v4**: OAuth 2.0 authentication supporting Google Provider.
- **MongoDB Node.js Driver**: Stores saved resumes with their analyses, rewrites and cover letters, plus daily AI usage counts.

### Documents
- **pdfjs-dist** and **mammoth**: Read text from PDF and DOCX files.
- **pdfmake** and **docx**: Create PDF and DOCX downloads.

---

## Key Features

| Feature | Guests | Signed in |
| --- | --- | --- |
| Read `.pdf`, `.docx` and `.txt` files up to 5 MB | Yes | Yes |
| Match score from 0 to 100 (an AI estimate, not an employer's ATS score) | Yes | Yes |
| Strengths, improvements and missing keywords | Preview | Full |
| Keyword checklist: key job terms found in or missing from the resume | No | Yes |
| Tailored resume that can be edited and saved | No | Yes |
| Before and after view that highlights removed and new wording | No | Yes |
| Reuse a saved resume for another job without uploading it again | No | Yes |
| Cover letter that can be edited and saved | No | Yes |
| Application tracker: status, job link, date applied and notes for each job | No | Yes |
| Links from PDF and DOCX resumes kept in the tailored version and downloads | No | Yes |
| PDF and DOCX downloads | No | Yes |
| Saved history: reopen, edit the job description, delete | No | Yes |
| AI requests per day (default) | 3 | 10 |

Each analysis, rewrite and cover letter counts as one AI request. Failed requests are not counted.

The AI is instructed to use only facts from the original resume, but it can still make mistakes. Always review a draft before sending it.

---

## Environment Configuration

Create a `.env.local` file in the project root directory containing the following keys:

```env
# Authentication Configuration
AUTH_SECRET="your-32-character-secret"
NEXTAUTH_URL="http://localhost:3000"
AUTH_GOOGLE_ID="your-google-oauth-client-id"
AUTH_GOOGLE_SECRET="your-google-oauth-client-secret"

# Database Configuration
MONGODB_URI="mongodb+srv://user:password@cluster.mongodb.net/?appName=Cluster0"
MONGODB_DB="resume_ai"

# AI Provider Configuration
GOOGLE_GENERATIVE_AI_API_KEY="your-google-ai-studio-api-key"

# Optional: AI requests allowed per day (UTC)
AI_DAILY_LIMIT_USER="10"
AI_DAILY_LIMIT_GUEST="3"
```

---

## Getting Started

### Prerequisites

Ensure the following tools are installed locally:
- Node.js 20.x or later
- pnpm (recommended) or npm/yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Rukkyoo/resume.git
   cd resume/rez
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Start the development server:
   ```bash
   pnpm run dev
   ```

4. Open `http://localhost:3000` in your web browser.

---

## Chrome Extension

The `extension` folder holds a Chrome extension that adds a side panel next to any job post. Highlight the job description and select **Use selected text**, or paste it. Then choose a resume and select **Continue to ResumeAI**. The site opens in a new tab with the form filled in, including the link to the job post.

To install it:
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Select **Load unpacked** and choose the `extension` folder.
3. Pin ResumeAI from the extensions menu, then select its icon on a job post.

It connects to `https://rezzyt.vercel.app`. To use another address, such as `http://localhost:3000` during development, change it under `content_scripts` > `matches` in `extension/manifest.json`, keep the `/*` at the end, and reload the extension. Change it back before you publish.

The extension can read a page only after you select its icon there, and only takes the text you highlighted and the page address. If **Use selected text** does not work after you change pages, select the icon again.

The job and resume are held in browser memory until you start the analysis, for up to 30 minutes. If you tick **Remember my resume on this computer**, the file is kept in the browser's storage until you remove it.

The `chrome-store` folder holds the images and text for the Chrome Web Store, and the steps to package the extension.

---

## API Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/chat` | POST | Analyze a resume against a job description |
| `/api/resumes` | GET, POST | List or save the user's analyses |
| `/api/resumes/[id]` | PATCH, DELETE | Edit the job description, tailored resume, cover letter or job details, or delete the record |
| `/api/applications` | POST | Add a job to the tracker without a resume |
| `/api/resumes/[id]/rewrite` | POST | Generate the tailored resume |
| `/api/resumes/[id]/cover-letter` | POST | Generate the cover letter |

The `/api/resumes` and `/api/applications` routes require sign-in.

---

## Production Build & Deployment

To verify and construct the optimized production bundle:

```bash
pnpm run build
```

To run the production build locally:

```bash
pnpm start
```

When deploying to Vercel or similar serverless platforms, ensure all environment variables listed in `.env.local` are configured within your deployment project settings.

`AUTH_SECRET` is required in production: sign-in does not work without it.

---

## Troubleshooting

- **`querySrv ENOTFOUND` or resumes not loading**: The MongoDB cluster may be paused or its address may have changed. Check it in MongoDB Atlas.
- **"Analysis failed"**: The Gemini API may be overloaded or its daily quota used up. The free plan has a low daily limit that is shared by all users of the app.
- **`Expected workStore to be initialized` during a build on Windows**: The terminal path starts with a lowercase drive letter. Run `cd` to the same folder with an uppercase one (`C:\...`) and build again.
