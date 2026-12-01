# AI Development Log

This log documents key prompts, design iterations, and cases where AI-generated code was wrong, how the issue was detected, and how it was fixed.

---

## Key Prompts & Interactions

1. **Initial Architecture & Backend Scaffolding**
   - *Prompt:* Design an Express + SQLite + Socket.IO backend supporting visitor identification, consent logging, Multer file validation, and a FIFO slideshow queue for concurrent uploads.
   - *Outcome:* Generated `server/db/database.js`, `queueService.js`, `visitorService.js`, and REST routes under `server/routes/`.

2. **Returning Visitor Identification & Privacy PIN**
   - *Prompt:* Add returning-visitor detection using normalized name + optional identifier, issue a 4-digit PIN, and allow visitors to withdraw consent and purge their photos.
   - *Outcome:* Implemented `POST /api/visitors/identify` and `POST /api/visitors/withdraw-consent` with `consent_logs` audit entries.

3. **Automated Test Suite Creation**
   - *Prompt:* Write Jest + Supertest tests for upload validation (missing name, missing consent, `.txt` rejection), FIFO queue ordering, past-photo capping, and safety checks.
   - *Outcome:* Created `tests/upload.test.js`, `tests/queue.test.js`, `tests/visitor.test.js`, and `tests/ai.test.js` (22 passing tests).

4. **Brand-New Light-Theme Control Panel (`/console`)**
   - *Prompt:* Replace the old copied dashboard template with a completely original light-theme control panel using modern HTML/CSS patterns (`<dialog>`, responsive `@container` tables, `popover="manual"` toasts, accessible tabs).
   - *Outcome:* Built `public/console.html`, `public/css/panel.css`, and `public/js/panel.js`.

5. **Unified Light-Theme Redesign for Portal (`/`) & Smart TV (`/display`)**
   - *Prompt:* Redesign the Visitor Upload Portal and Smart TV Display in the same original light-theme design system while preserving all existing API and Socket.IO bindings.
   - *Outcome:* Rebuilt `public/portal.html`, `public/css/portal.css`, `public/display.html`, and `public/css/display.css`, and removed legacy unused files (`admin.html`, `theme.css`, `event-console.js`).

6. **Repository Documentation & Compliance Audit**
   - *Prompt:* Audit the codebase and produce `README.md`, `ASSUMPTIONS.md`, `ARCHITECTURE.md`, `AI_LOG.md`, and verify `.env.example` has only placeholders.
   - *Outcome:* Verified schema, routes, and environment config, and generated all required repository documentation.

---

## Cases Where the AI Was Wrong (and How They Were Fixed)

### Case 1: `display: grid` Overriding the HTML `hidden` Attribute
- **What the AI did wrong:** In the new `public/css/panel.css`, `.auth-stage` and `.studio-workspace` were styled with `display: grid;`, while `panel.js` toggled visibility using `authPanel.hidden = true` and `dashboardSection.hidden = false`.
- **How we noticed:** After unlocking `/console` with `admin123`, the toast reported *"Control Panel unlocked"*, but the login screen remained visible because `display: grid` has higher CSS specificity than the browser's default `[hidden] { display: none; }` rule.
- **How we fixed it:** Added `[hidden]:not([hidden="until-found"]) { display: none !important; }` to `public/css/panel.css`, which restored `hidden` toggling for the auth gate and workspace while preserving `hidden="until-found"` for inactive tab panels.

### Case 2: Broken Stylesheet Link & Unescaped `innerHTML` in Legacy Console
- **What the AI did wrong:** The earlier `console.html` referenced `<link rel="stylesheet" href="/css/styles.css">` (a file that did not exist—only `theme.css` existed), and `event-console.js` interpolated visitor names and filenames directly into `innerHTML`.
- **How we noticed:** Inspecting `public/console.html` and `public/css/` showed a 404 stylesheet path, and reviewing `event-console.js` revealed unescaped user strings in table/card templates.
- **How we fixed it:** Built dedicated stylesheets (`panel.css`, `portal.css`, `display.css`) with verified paths and added an `escapeHtml()` helper in `public/js/panel.js` for all visitor-supplied text rendered in the DOM.
