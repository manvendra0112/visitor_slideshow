# System Architecture

## 1. Tech Stack & Rationale

| Layer | Technology | Why Chosen |
| :--- | :--- | :--- |
| **Server / API** | Node.js + Express 5 | Lightweight, single-language JavaScript stack; clean routing and middleware for multipart uploads and static assets. |
| **Real-Time Sync** | Socket.IO 4 | Sub-second push updates from server to Smart TV (`/display`) and Control Panel (`/console`) for slide changes, queue updates, reactions, and announcements. |
| **File Uploads** | Multer 2 | Streamlined multipart/form-data handling with per-file size limits (`10 MB`) and batch count limits (`5` files). |
| **Database** | SQLite 3 (WAL mode) | Zero-configuration embedded relational DB with Write-Ahead Logging for concurrent visitor/photo writes and foreign-key cascades. |
| **Frontend** | Vanilla HTML5 / CSS3 / ES6 JS | Zero build step, fast load times on mobile browsers and Smart TVs, and full control over light-theme accessibility (`<dialog>`, `popover="manual"`, `@container` queries). |
| **Testing** | Jest + Supertest | Automated unit and HTTP integration tests covering upload validation, visitor identity, queue FIFO behavior, and safety checks. |

---

## 2. Architecture & Data Flow Diagram

```mermaid
flowchart LR
  Guest["Visitor Phone (/)"] -->|"POST /api/visitors/identify\nPOST /api/upload (Multer)"| API["Express API Server"]
  Admin["Host Control Panel (/console)"] -->|"REST /api/admin/*\n(x-admin-key)"| API
  API -->|"Validate & Inspect"| Safety["Validation & Safety Service"]
  Safety -->|"Store Metadata"| DB[("SQLite (WAL)\nvisitors, photos, consent_logs")]
  Safety -->|"Save Image"| Disk["/public/uploads"]
  API -->|"Enqueue Batch"| Queue["FIFO Slideshow Queue"]
  Queue -->|"Socket.IO Events\nslideshow:slide-change\nslideshow:queue-update"| TV["Smart TV Display (/display)"]
  Queue -->|"Socket.IO Sync"| Admin
```

---

## 3. Data Model (`server/db/database.js`)

```mermaid
erDiagram
  VISITORS ||--o{ PHOTOS : "uploads"
  VISITORS ||--o{ CONSENT_LOGS : "records"

  VISITORS {
    TEXT id PK
    TEXT name
    TEXT normalized_name
    TEXT identifier
    TEXT pin
    INTEGER consent_given
    TEXT consent_timestamp
    INTEGER visit_count
    TEXT first_visited_at
    TEXT last_visited_at
  }

  PHOTOS {
    TEXT id PK
    TEXT visitor_id FK
    TEXT filename
    TEXT original_name
    TEXT mime_type
    INTEGER file_size
    INTEGER is_active
    TEXT visit_batch_id
    TEXT created_at
    TEXT expires_at
  }

  CONSENT_LOGS {
    TEXT id PK
    TEXT visitor_id
    TEXT action
    TEXT ip_hash
    TEXT timestamp
    TEXT details
  }

  SLIDESHOW_SETTINGS {
    TEXT key PK
    TEXT value
  }
```
