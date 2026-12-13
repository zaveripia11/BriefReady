# Security notes

- Keep `GEMINI_API_KEY` in local `.env` or Vercel server-side Environment Variables only.
- Never add the key to `VITE_*` variables, React code, source files, screenshots, chat prompts, or Git commits.
- `.env` and `.env.*` are ignored by Git; `.env.example` contains placeholders only.
- Gemini calls happen only in `src/lib/server/analysis.js`, reached by `/api/analyze`.
- The browser never calls Google Gemini directly.
- This demo endpoint is public. Its in-memory rate limiting is best-effort only; rotate the key immediately if exposure is suspected.
