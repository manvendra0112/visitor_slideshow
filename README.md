# Event Photo Hub — Smart TV Live Slideshow

A real-time event photo slideshow web app built with **Node.js**, **Express**, **Socket.IO**, and vanilla **HTML5 / CSS3 / ES6 JavaScript**. Guests scan a QR code on the venue Smart TV to upload photos from their phones, which immediately appear in the live slideshow.

---

## Panels & Routes

| Panel | Route | Files | Purpose |
| :--- | :--- | :--- | :--- |
| **Guest Upload Portal** | `/` | `public/portal.html`, `public/js/guest-portal.js` | Mobile-first upload portal where guests enter their name & contact, upload up to 5 photos (JPG/PNG/WEBP, 10MB max), send live emoji reactions, use 1-click Digital Pass auto-fill, or delete their photos using a 4-digit PIN. |
| **Smart TV Display** | `/display` | `public/display.html`, `public/js/live-display.js` | Full-screen crossfade slideshow synced in real time via Socket.IO. Shows arrival banners, "Up Next" queue status, floating emoji reactions, standby QR code when idle, and a clean edge-to-edge fullscreen mode. |
| **Event Console (Admin)** | `/console` | `public/console.html`, `public/js/event-console.js` | Live moderation and control dashboard with 5 real-time KPIs, live TV screen preview, playback & slide-duration controls, photo moderation (search/filter/hide/restore), visitor directory with CSV export, live announcement broadcaster, and branding/theme studio. |

---

## How to Run

1. **Install dependencies** (first time only):
   ```bash
   npm install
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Open in browser** (default port `3000`):
   - **Guest Upload Portal**: http://localhost:3000/
   - **Smart TV Display**: http://localhost:3000/display
   - **Event Console (Admin)**: http://localhost:3000/console
