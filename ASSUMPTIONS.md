# Design Assumptions & Gap Resolutions

This document records every requirement gap in the Visitor Photo Slideshow specification and the design choices made to address them.

---

## 1. Returning Visitor Identification

- **Gap:** Asking only for a visitor's name is ambiguous (two people can share a first name, or a returning visitor might type a slightly different capitalization/spacing).
- **Choice:** Normalize the visitor's name (`normalized_name` = trimmed, lowercased) paired with an optional `identifier` (phone number or email) as a unique composite index `(normalized_name, identifier)` in SQLite.
- **Why:**
  - Keeps friction low for quick event check-ins (identifier is optional, defaulting cleanly when omitted).
  - Prevents accidental collisions when an email or phone number is provided.
  - Issues a **4-digit Privacy PIN** and a **Returning Visitor QR Pass** so returning guests can one-tap auto-fill their identity and choose whether to include their previous photos in the new slideshow batch.

---

## 2. Privacy & Public Display Consent

- **Gap:** Photos of guests are displayed publicly on a shared Smart TV, requiring explicit consent and a way for guests to revoke consent later.
- **Choice:**
  1. **Mandatory Opt-In:** Uploads are rejected (`400 Bad Request`) unless `consentCheckbox` is checked (`REQUIRE_CONSENT=true`).
  2. **Self-Service Deletion (Right to Withdraw):** Every visitor receives a 4-digit PIN (custom or auto-generated) that lets them permanently purge their photos and withdraw consent via the *"Delete My Photos"* tab on `/`.
  3. **Immutable Audit Trail:** All consent grants, withdrawals, and host moderation takedowns are recorded in the `consent_logs` table and viewable in the Control Panel's Privacy Audit tab.
  4. **Host Moderation:** Event hosts can instantly hide or restore any photo from `/console` without deleting the audit history.
  5. **Retention Window:** Configurable `RETENTION_HOURS=24` in `.env` for automatic expiry metadata (`expires_at`).

---

## 3. File Validation & Upload Size Limits

- **Gap:** Accepting arbitrary files risks broken TV slides, disk exhaustion, or malicious payloads.
- **Choice:**
  - **Allowed Formats:** `image/jpeg`, `image/png`, `image/webp` only (enforced both client-side on `<input accept>` and server-side in Multer + error middleware).
  - **Size & Batch Caps:** Max `10 MB` per file (`MAX_FILE_SIZE_MB=10`) and max `5` photos per upload (`MAX_FILES_PER_UPLOAD=5`).
  - **Content Safety Check:** Uploaded buffers are inspected in `server/services/aiService.js` to reject disguised executables (e.g. `MZ` header) or embedded script payloads.

---

## 4. Concurrent Uploads (Multiple People Uploading at Once)

- **Gap:** When several visitors finish uploading simultaneously, photos must not overwrite each other or cut off someone's active slideshow mid-view.
- **Choice:**
  - **FIFO Batch Queue (`queueService.js`):** Each completed upload creates a `visit_batch_id`. If the TV is idle, the batch plays immediately; if a batch is already playing, incoming batches are queued in FIFO order and broadcast via Socket.IO (`slideshow:queue-update` / "Up Next" pill).
  - **Past Photo Cap:** When a returning visitor uploads new photos, their previous photos are included up to a configured cap so one returning guest cannot monopolize the screen ahead of other queued guests.
  - **Database Concurrency:** SQLite is configured with `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;` to handle concurrent reads and writes safely.

---

## 5. Slideshow Timing & Idle Behavior

- **Gap:** No exact slide duration or idle-screen behavior was specified.
- **Choice:** Default slide duration is `6` seconds (`SLIDESHOW_DURATION_SECONDS=6`), adjustable live between `2s` and `30s` from `/console` or `/display`. When no active photos exist, `/display` shows a standby welcome card with a scannable QR code pointing to the upload portal.
