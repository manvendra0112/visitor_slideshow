# ShowDeck Studio — Visitor Photo Slideshow

A real-time event photo slideshow web application built with **Node.js**, **Express**, **Socket.IO**, **SQLite**, and **HTML5 / CSS3 / ES6 JavaScript** in a unified light-theme UI. Visitors scan a QR code on the venue Smart TV, enter their name and photos, and immediately see their photos play on the live display—including previous photos when they visit again.

---

## Application Views & Routes

| View | Route | Key Files | Purpose |
| :--- | :--- | :--- | :--- |
| **Visitor Upload Portal** | `/` | `public/portal.html`, `public/css/portal.css`, `public/js/guest-portal.js` | Mobile-friendly portal where guests enter their name & optional contact, upload up to 5 photos (JPG/PNG/WEBP, 10 MB max), confirm public display consent, send live emoji reactions, use a Returning Visitor Pass, or permanently delete their photos with a 4-digit PIN. |
| **Smart TV Display** | `/display` | `public/display.html`, `public/css/display.css`, `public/js/live-display.js` | Full-screen light-theme gallery display synced in real time via Socket.IO. Shows visitor arrival banners, returning-visitor badges, "Up Next" queue status, floating emoji reactions, and a standby QR code when idle. |
| **Host Control Panel** | `/console` | `public/console.html`, `public/css/panel.css`, `public/js/panel.js` | PIN/key-protected studio dashboard with 5 telemetry KPIs, live TV monitor, playback controls, slide-duration slider, photo moderation (search/filter/inspect/hide/restore), visitor & consent directory with CSV export, live TV announcements, branding settings, and privacy audit log. |

---

## Tech Stack

- **Backend:** Node.js, Express 5, Socket.IO 4, Multer (multipart uploads), `qrcode`
- **Database:** SQLite 3 (WAL mode enabled for concurrent reads/writes)
- **Frontend:** Vanilla HTML5, CSS3 (light theme with `@container` queries, native `<dialog>`, Popover API), ES6 JavaScript
- **Testing:** Jest 30 + Supertest 7

---

## Setup & Run Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and update `ADMIN_API_KEY` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Open in browser** (default port `3000`):
   - **Visitor Upload Portal:** http://localhost:3000/
   - **Smart TV Display:** http://localhost:3000/display
   - **Host Control Panel:** http://localhost:3000/console (default host key: `admin123` if `ADMIN_API_KEY` is not set)
   - **Health Check:** http://localhost:3000/api/health

5. **Run automated tests:**
   ```bash
   npm test
   ```

---

## Additional Documentation

- [ASSUMPTIONS.md](./ASSUMPTIONS.md) — Design decisions, returning visitor identification, privacy/consent, file validation, and concurrency handling
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Tech stack rationale, SQLite data model, and system diagrams
- [AI_LOG.md](./AI_LOG.md) — Key AI prompts, mistakes caught, and fixes applied
- [.env.example](./.env.example) — Environment variable placeholders
