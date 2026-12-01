# 10-Step Setup, Run & Deployment Guide

1. **Verify Node.js Installation**
   Ensure Node.js (v18+) and npm are installed by running `node -v` and `npm -v`.

2. **Install Backend Dependencies**
   Navigate to `backend/` and run `npm install` to install `express`, `better-sqlite3`, and `cors`.

3. **Install Frontend Dependencies**
   Navigate to `frontend/` and run `npm install` to install Vue 3, Vite, and Tailwind CSS.

4. **Build the Frontend Bundle**
   Inside `frontend/`, run `npm run build` to compile the production assets into `frontend/dist/`.

5. **Initialize the SQLite Database**
   Start the backend once to automatically create `notes.db` in WAL mode and seed the initial `"Quick Start"` note.

6. **Start the Unified Server**
   Run `node backend/server.js` (or `npm start` inside `backend/`) to serve both `/api/notes` and `frontend/dist` on `http://localhost:3000`.

7. **Test Create & Read Operations**
   Open `http://localhost:3000`, create a new note using the sidebar form, and verify it appears in the card grid.

8. **Test Search & Update Operations**
   Filter notes using the top search bar, click **Edit** on a card, modify the text, and click **Update Note**.

9. **Test Delete Confirmation Modal**
   Click **Delete** on a card, verify the custom modal displays the note's title, and confirm deletion.

10. **Deploy with Docker (Optional)**
    Run `docker compose up --build -d` from the project root to launch the containerized app with persistent SQLite storage.
