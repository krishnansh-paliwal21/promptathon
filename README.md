# Smart Email Writing Assistant

A full-stack university productivity application that helps students and campus club coordinators draft, edit, copy, and manage professional emails using Google Gemini AI, Firebase Authentication, and Cloud Firestore. The application generates editable drafts only and never sends emails automatically.

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons, Firebase Client SDK (`firebase/auth`, `firebase/firestore`)
- **Backend:** Node.js, Express, TypeScript (`tsx`), `@google/genai` SDK (`gemini-4-hydrogen`), `firebase-admin/auth` (ID token verification), `cors`, `express-rate-limit`
- **Database & Auth:** Firebase Authentication & Cloud Firestore (Enterprise edition with deployed `firestore.rules`)
- **Testing & Rules Validation:** Vitest, Supertest, ESLint (`@firebase/eslint-plugin-security-rules`)

## Project Structure

- `server.ts` — Full-stack entry point serving the Express API and Vite middleware (dev) or built SPA (production) on port `3000`.
- `server/app.ts` — Express API routes, environment-based CORS, rate limiting, and error handling.
- `server/config/validation.ts` — Input validation synchronized with `firebase-blueprint.json` and `firestore.rules`.
- `server/services/geminiService.ts` — Server-side Gemini email generation using `@google/genai` and structured JSON output.
- `server/middleware/authMiddleware.ts` — Firebase ID token verification (`verifyIdToken`) and verified-email guard.
- `server/services/firestoreDraftsStore.ts` — Per-user Firestore REST repository enforcing server-side ownership checks and server timestamps.
- `src/` — React frontend (Authentication, Compose, Draft Editor, Saved Drafts, Writing Tips, API client, and Firebase setup).
- `firebase-blueprint.json` & `firestore.rules` — Data schema blueprint and hardened Firestore security rules.
- `tests/api.test.ts` & `firestore.rules.test.ts` — Automated API and security-rule test suites.

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see below).
3. Start the full-stack development server (port `3000`):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

See `.env.example` for all supported variables:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Server-side Gemini API key configured in **Settings > Secrets**. Never exposed to the browser. |
| `APP_URL` | Optional | Public URL of the deployed application (automatically added to CORS allowlist). |
| `ALLOWED_ORIGINS` | Optional | Comma-separated list of external frontend origins allowed to call `/api/*`. |
| `PORT` | Optional | Listening port (defaults to `3000`). |

## Firebase Setup Instructions

Firebase has been provisioned for project `hidden-bonito-pg33w` with configuration saved in `firebase-applet-config.json` and hardened rules deployed from `firestore.rules`.

- **Google Sign-In** is enabled out of the box and works immediately via popup sign-in.
- **Enabling Email/Password Sign-In (optional):**
  1. Open the [Firebase Console](https://console.firebase.google.com/project/hidden-bonito-pg33w/authentication/providers).
  2. Navigate to **Build → Authentication → Sign-in method**.
  3. Click **Add new provider → Email/Password**, toggle **Enable**, and click **Save**.
  4. New Email/Password sign-ups automatically receive a verification email; Firestore security rules require a verified email before saving drafts.

## Gemini API Configuration

- All Gemini requests run strictly on the server in `server/services/geminiService.ts` using `@google/genai` with model `gemini-4-hydrogen` and structured JSON schema output (`subject`, `body`).
- Manage your API key in **Settings > Secrets** (`GEMINI_API_KEY`). No API key is ever sent to the client or logged.

## Database Structure (`drafts` Collection)

Collection path: `/drafts/{draftId}`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `string` | Matches `{draftId}`, `^[a-zA-Z0-9_-]+$`, 1–128 chars, immutable |
| `owner_id` | `string` | Authenticated user's Firebase UID, immutable |
| `recipient_role` | `string` | `Professor`, `HOD`, `College Administration`, `Club Coordinator`, `Classmate`, `Other` |
| `purpose` | `string` | Required, 1–1500 chars |
| `tone` | `string` | `Formal`, `Polite`, `Professional`, `Friendly`, `Persuasive` |
| `key_points` | `string` | Optional, 0–2000 chars |
| `subject` | `string` | Required, 1–200 chars |
| `body` | `string` | Required, 1–10000 chars |
| `updated_at` | `timestamp` | Server-enforced timestamp (`request.time`) |

Security rules enforce default-deny on all other paths, strict `owner_id == request.auth.uid` ownership checks on `get`, `list`, `create`, `update`, and `delete`, verified email on writes, strict key allowlists (no extra shadow fields), and server-assigned timestamps.

## API Documentation

All protected endpoints require a Firebase ID token obtained from `await auth.currentUser.getIdToken()`:

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
Content-Type: application/json
```

### `GET /api/health`
Returns server health status (`200 OK`).

### `POST /api/generate-email`
Generates an editable email draft using Gemini AI.

**Request Body:**
```json
{
  "recipientRole": "Professor",
  "purpose": "Request an extension for an assignment",
  "tone": "Polite",
  "keyPoints": "I need additional time to complete the assignment."
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "draft": {
    "subject": "Request for Assignment Extension",
    "body": "Dear Professor [Last Name], ..."
  }
}
```

**Validation Error (`400 Bad Request`):** Returned if `recipientRole`, `purpose`, or `tone` is missing/blank or exceeds limits. Gemini is not called.

### `GET /api/drafts`
Returns all drafts owned by the authenticated user (`200 OK`).

### `POST /api/drafts`
Creates a new draft owned by the authenticated user (`201 Created`). Requires verified email.

### `GET /api/drafts/:id`
Retrieves a single draft owned by the authenticated user (`200 OK`, `403 Forbidden` for other users' drafts, `404 Not Found` if missing).

### `PUT /api/drafts/:id`
Updates an existing draft owned by the authenticated user (`200 OK`). Requires verified email.

### `DELETE /api/drafts/:id`
Deletes a draft owned by the authenticated user (`200 OK`). Requires verified email.

## Seed / Sample Drafts Instructions

When your **Saved Drafts** list is empty, click **Add Sample Campus Drafts** in the UI to save 3 realistic starter university drafts directly into your Firestore account. No drafts are auto-seeded on page load.

## Deployment Instructions

1. Run `npm run build` to compile the React frontend into `dist/`.
2. Set `NODE_ENV=production`, `GEMINI_API_KEY`, `APP_URL`, and (if calling from another domain) `ALLOWED_ORIGINS` in your hosting environment.
3. Start the production server with `npm start` (`node server.ts`).
4. Review and harden `firestore.rules` in the Firebase Console before sharing broadly.

## Test Results

Run all automated tests with:
```bash
npm test
```

Latest verified run:
- `tests/api.test.ts` — **10/10 passed** (valid Gemini generation, empty purpose rejection, missing recipient role rejection, missing tone rejection, Gemini API error handling, unauthenticated request rejection, full draft CRUD lifecycle, cross-user read/edit/delete prevention, unverified email write guard, CORS enforcement)
- `firestore.rules.test.ts` — **4/4 passed** (default-deny safety net, ownership & verified-email rules, strict key allowlists & server timestamps, blueprint limit/enum synchronization)
- `npx eslint firestore.rules` — **0 errors, 0 warnings**
