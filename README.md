# BriefReady — The Scope Receipt

BriefReady turns an informal client project request into a draft brief that separates **Confirmed**, **Unclear**, and **Missing** requirements. It keeps the original request visible, checks supporting quotations with independent JavaScript logic, flags vague terms, suggests prioritised client questions, and creates an editable brief and deliverables checklist.

## Round 2 MVP scope

### Implemented in this codebase
- Paste a client request and retain the original text beside the analysis.
- Gemini-based structured extraction into Confirmed, Unclear and Missing.
- Quote-Lock verification in application code (not left to the model).
- Contextual vague-word detection with clarifying questions.
- Editable project brief with unresolved fields defaulting to `To be confirmed`.
- Deliverables checklist with interactive checkboxes.
- Client questions grouped by estimate/build/later priority.
- Copy brief, questions and full Scope Receipt.
- Loading, validation, API error and retry states.
- No login, project database or persistent message history.

### Deliberately outside Round 2 scope
Completeness score, advanced hidden-dependency detection, accounts, saved briefs, PDF export, and third-party platform integrations.

## Technology
- React 19 + Vite 7 + TypeScript for the client interface.
- Node.js 22+ and Express for local development API.
- Vercel Node Function at `api/analyze.js` for deployment.
- Google Gemini Developer API using `@google/genai`.
- JavaScript quotation validation in `src/lib/quoteLock.js`.

The default model is `gemini-3.8-flash`, configurable using `GEMINI_MODEL` if that model is not enabled for a particular API key.

## Requirements
- Node.js 22 or later.
- A Gemini Developer API key from Google AI Studio.

## Run locally

1. Download and extract the project ZIP. Open a blank JavaScript/React project in StackBlitz, then drag the extracted project files and folders into the StackBlitz file explorer (StackBlitz documents folder/file drag-and-drop import). Alternatively, push the folder to a public GitHub repository and open `https://stackblitz.com/fork/github/USERNAME/REPOSITORY`.
2. In the StackBlitz terminal, run:

   ```bash
   npm install
   ```

3. Create a `.env` file from `.env.example` in the project root and set `GEMINI_API_KEY` to your own key. Never paste the key in source code or commit `.env`.
4. Start the frontend and local API together:

   ```bash
   npm run dev
   ```

5. Open the Vite URL shown in the terminal. The frontend proxies `/api` to the local Express API.

## Deploy to Vercel

1. Push this project to a GitHub repository you control.
2. In Vercel, import the GitHub repository as a new project.
3. Set `GEMINI_API_KEY` in **Project Settings → Environment Variables** for Production (and Preview if you intend to test preview deployments). Optionally set `GEMINI_MODEL`.
4. Deploy. Vercel detects Vite and the Node Function in `api/analyze.js`.
5. Test the deployed URL in a private/incognito browser window.
6. Test the core path: paste request → analyse → inspect evidence → edit brief → tick checklist → copy output.

Vercel's Hobby plan is free for personal projects/development, but check its current terms and limits before relying on it for an event submission. The API key is a server-only environment variable and is never read by browser code.

## Quote-Lock design

`verifyQuote(originalText, quote)` normalises Unicode compatibility forms, curly quotes, case and repeated whitespace, then performs exact substring matching with word-boundary checks. A Confirmed item without a matching quotation is demoted to Unclear and marked `sourceVerified: false`. Unclear items and vague-term quotes also show whether their quotation was found.

A text match only proves the phrase appears in the source request. It does not prove the AI understood the phrase correctly; human review remains required.

## Privacy and operational notes

- Requests are sent to Google's Gemini API for analysis.
- The application does not persist client messages in a database.
- The server does not log request bodies or API keys.
- Avoid submitting confidential or sensitive client information. Review Google's current Gemini API data-use terms for the applicable billing tier.
- A small in-memory per-process rate guard limits repeated requests. It is best-effort and is not a distributed production rate limiter.
- The hosted endpoint is publicly callable. For a real production service, add stronger abuse protection and monitoring.

## Tests

Run:

```bash
npm test
```

The current tests cover exact evidence matching, whitespace and case normalisation, fabricated quotes, empty quotes, and accidental substring matches.

Run the production build:

```bash
npm run build
```

## Changes from Round 1
- Refined the original requirement-analysis idea into the **Scope Receipt** experience.
- Added **Quote-Lock** as an explicit, independently verified evidence check.
- Added priority labels for missing decisions: blocks estimate, blocks build, or can wait.
- Added editable brief, deliverables checklist and copy-ready client questions as the central workflow.
- Kept authentication, persistent storage and integrations outside the MVP to fit an individual build.

## Three meaningful Round 3 improvements
1. **Interactive Clarification Loop:** enter client answers and update previously missing or unclear fields with new evidence.
2. **Scope Drift Radar:** compare a follow-up client request with the current Scope Receipt and highlight added, removed or altered deliverables.
3. **Versioned Scope Receipt:** produce a client-ready versioned record showing confirmed requirements and changes over time.

## Individual contribution and AI disclosure
This is an individual project. The participant is responsible for product decisions, setup, integration, review, testing, deployment and submission. AI assistance is used for code drafting and runtime requirement analysis; the Gemini model is called by the product at runtime. Specific tools and generated components should be disclosed accurately in the final event submission.

## Known limitations
- Gemini classifications can still be mistaken and need human review.
- Quote-Lock verifies text presence, not semantic correctness.
- Rate limiting is in-memory and resets between serverless instances/cold starts.
- No persistent project history is provided by design.
- This codebase must be installed, configured with a valid API key, deployed and tested in the user's accounts before it can be submitted as a live product.
