# BriefReady: the Scope Receipt

### Make the scope mean something.

**BriefReady** turns an informal client project request into a structured, editable project brief. It shows freelancers and small teams what the client has confirmed, what is still unclear, and what is missing, so they know where they stand before committing to a project.

<p align="center">
  <a href="https://briefready-bice-mu.vercel.app/"><strong>Live application ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/zaveripia11/BriefReady"><strong>GitHub repository ↗</strong></a>
</p>

---

## 1. The problem

Freelancers and small teams usually get project requirements over WhatsApp, email, or a quick conversation. A request can sound complete and still leave a lot open:

- Which pages and features are actually required?
- Who is responsible for content and assets?
- Is online payment expected?
- What are the confirmed budget and deadline?
- What counts as "done"?
- Which decisions have to be settled before development starts?

When assumptions fill these gaps, the client and the developer end up expecting different things. That leads to scope creep, rework, and disagreements.

## 2. The solution

BriefReady converts an informal request into a **Scope Receipt**. Each extracted requirement goes into one of three categories:

| Category | Meaning |
|---|---|
| Confirmed | The original request clearly supports it |
| Unclear | It was mentioned but needs clarification |
| Missing | Important information the request never gave |

The original request stays visible next to the analysis. BriefReady also checks the supporting quotes, flags vague language, detects contradictions, and generates clarification questions ranked by priority.

You end up with an editable project brief and a deliverables checklist to review before agreeing to a scope.

> **My rule:** AI can help interpret a request, but it should never silently turn an assumption into confirmed scope.

## 3. Key features

### Requirement analysis
- Paste an informal client request.
- The original request stays next to the generated analysis.
- Requirements are sorted into Confirmed, Unclear and Missing.
- Vague terms are flagged, with suggested questions to clear them up.
- Conflicting requirements are detected and keep their original wording.

### Evidence and Quote-Lock
- Supporting quotes are checked against the original request independently of the language model.
- The check uses plain JavaScript logic, so it doesn't depend on the model alone.
- A Confirmed requirement whose quote can't be found is moved down to Unclear.
- The app shows whether each supporting quote was found in the original text.

Quote-Lock only checks that a quote appears in the text. It can't tell whether the requirement was understood correctly, so a person still needs to review the results.

### Decision triage
Unresolved decisions are ranked by how much they affect the project:

- **Blocks estimate:** needed before you can give a reliable estimate.
- **Blocks build:** needed before implementation can go ahead.
- **Can safely wait:** can be settled later.

### Clarification questions
- Questions are written so you can send them straight to the client.
- They are grouped by priority.
- Each one can be yes/no, choose-one, or short text.
- Overlapping questions from different sources are merged.

### Editable Scope Receipt
- Generates an editable project brief.
- Creates a deliverables checklist with checkboxes you can tick.
- You can copy the brief, the clarification questions, or the whole Scope Receipt.
- Fields that are still unresolved stay marked as needing confirmation.

## 4. Round 3: improvements delivered

Round 3 was about making BriefReady more useful and more reliable than the first MVP. These three improvements came out of the Round 2 submission.

### 01. Decision triage by project impact

**Delivered**

Unresolved requirements are ranked by how much they affect estimation and implementation. Instead of treating every open question the same, BriefReady shows which decisions need attention first.

### 02. Reply-ready clarification cards

**Delivered**

Clarification questions come in practical answer formats: yes/no, choose-one, and short text. They are prioritised and grouped, which makes it easier for a freelancer to collect what they need from a client.

### 03. Reliability evaluation and contradiction checks

**Delivered through application logic and automated tests.**

This includes:

- Quote-Lock validation of supporting quotes.
- Detection of conflicting deadlines, budgets and feature requirements.
- Conflicting source statements are kept as written.
- Requirements are separated into verified, inferred, unverified and conflicted.
- Triage priority and the reason behind it are handled.
- Clarification questions are deduplicated.

The automated test suite currently passes **27 out of 27 tests**.

I haven't built a larger labelled benchmark dataset or run a quantitative accuracy evaluation of the AI extraction, so I'm not claiming any accuracy score.

## 5. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19 |
| Build tool | Vite 7 |
| Language | TypeScript |
| Local development API | Node.js and Express |
| Deployment API | Vercel Node Function |
| AI integration | Google Gemini Developer API |
| AI SDK | `@google/genai` |
| Evidence validation | JavaScript Quote-Lock |
| Hosting | Vercel |
| Source control | GitHub |

### Architecture

```text
             CLIENT REQUEST
                    |
                    v
             REACT FRONTEND
                    |
                    v
              SERVER API
                    |
                    v
              GEMINI API
                    |
                    v
          STRUCTURED ANALYSIS
                    |
                    v
          JAVASCRIPT QUOTE-LOCK
                    |
                    v
          SCOPE RECEIPT REVIEW
                    |
                    v
         EDITABLE BRIEF & CHECKLIST
```

Gemini handles the language understanding and structured analysis. Separate application logic then checks the quotes and runs deterministic checks before anything is shown for review.

The Gemini API key is a server-side environment variable. Never commit it to the repository or put it in frontend code.

## 6. Getting started

### Prerequisites

- Node.js 22 or later
- npm
- A Gemini Developer API key from Google AI Studio

### Clone the repository

```bash
git clone https://github.com/zaveripia11/BriefReady.git
cd BriefReady
```

### Install dependencies

```bash
npm install
```

### Set up environment variables

Create a `.env` file in the project root, using `.env.example` as a reference, and add your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
```

Don't commit `.env` or expose your key in client-side code.

### Run locally

```bash
npm run dev
```

Open the local URL shown in the terminal. The dev setup runs the frontend and the local Express API together, and API requests go through the Vite dev server proxy.

## 7. Deploying on Vercel

BriefReady is deployed on Vercel. To deploy your own copy:

1. Push the project to a GitHub repository.
2. Import the repository into Vercel.
3. Open **Project Settings → Environment Variables**.
4. Add `GEMINI_API_KEY`.
5. Add any optional model setting the app needs.
6. Deploy.
7. Test the deployed app in a private browser window.

**Production app:** https://briefready-bice-mu.vercel.app/

## 8. Testing and reliability

The project has automated tests for the core behaviour.

<details>
<summary><strong>Latest automated test result</strong></summary>

**27 passed · 0 failed**

</details>

The tests cover:

- Exact quote matching.
- Whitespace and case normalisation.
- Rejection of made-up quotes.
- Empty quote handling.
- Accidental substring matches.
- Conflicting deadlines and budgets.
- Contradiction detection.
- Requirement classification.
- Triage priority and priority reasons.
- Clarification question deduplication.
- Response format normalisation.

The TypeScript check and the Vite production build also pass.

These tests show that the application logic behaves as intended. They are not a benchmark of AI extraction accuracy or a real-world usability study.

## 9. Privacy, security and responsible AI

BriefReady sends submitted client requests to Google's Gemini API for analysis.

The app:
- Keeps the API key in server-side configuration.
- Doesn't need user authentication for its core workflow.
- Has no database and doesn't save project history.
- Doesn't intentionally log request bodies or API keys.
- Validates quotes independently to cut down on unsupported evidence claims.

A matching quote doesn't mean the model understood the client correctly. Review the results and get the client's confirmation before treating a scope as agreed.

Avoid submitting confidential client information unless you're comfortable with the provider's data-handling terms.

BriefReady helps with scoping a project. It isn't a legal contract. I haven't done formal security or accessibility audits.

## 10. Known limitations

- Gemini's classifications sometimes need human correction.
- Quote-Lock checks that text is present, not that it was understood correctly.
- Broad words like "modern", "premium" and "luxurious" may need extra clarification.
- The in-memory rate guard is best-effort and isn't a distributed production rate limiter.
- The hosted endpoint is publicly callable and would need stronger abuse protection for a bigger service.
- Saved project history, user accounts and third-party integrations are outside the current MVP.
- There is no quantitative benchmark for AI extraction accuracy.

## 11. Roadmap

| Horizon | Planned work |
|---|---|
| Near term | More reliability tests, better error handling, stronger edge-case detection |
| Medium term | Client collaboration, better clarification workflows, export formats |
| Long term | Saved project history, scope versioning, integrations with project-management tools |

Reliability, evidence traceability and day-to-day usefulness for freelancers and small teams come first.

## 12. Individual contribution and AI disclosure

**Project owner:** Pia Zaveri  
**Team structure:** Individual / solo project

I built BriefReady on my own. I handled the product planning, implementation, integration, testing, debugging, deployment and documentation.

I used AI tools for development help, mainly code drafting and debugging. Google Gemini is also part of the product itself, where it analyses client requests at runtime. The Quote-Lock verification is plain deterministic JavaScript.

## 13. Project links

- **Live application:** https://briefready-bice-mu.vercel.app/
- **GitHub repository:** https://github.com/zaveripia11/BriefReady

---

<p align="center">
  <strong>BriefReady: make the scope mean something.</strong><br/>
  <sub>Clarity before commitment.</sub>
</p>
