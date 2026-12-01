# Simple File Management System

A text-based notes manager built for the SuDu AI pre-task. It uses **Vue 3** (Composition API) with **Tailwind CSS** on the frontend, **Node.js / Express** for the REST API, and **SQLite** (`better-sqlite3`) for storage.

In production, the Express server serves both the `/api/notes` endpoints and the compiled `frontend/dist` bundle from a single port (`3000`).

## Project Structure

```text
├── backend/
│   ├── database.js       # SQLite setup (WAL mode) + initial seed note
│   ├── server.js         # Express API & static file serving
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.vue       # Main notes UI, search, sidebar form, delete modal
│   │   ├── main.js
│   │   └── style.css
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Running Locally

1. **Install dependencies**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Build the frontend**
   ```bash
   cd frontend && npm run build
   ```

3. **Start the server**
   ```bash
   cd backend && npm start
   ```
   Visit `http://localhost:3000`.

   If you want hot-reload while working on the UI, run `npm start` in `backend/` and `npm run dev` in `frontend/` (Vite proxies `/api` to `localhost:3000`).

## Running with Docker

```bash
docker compose up --build -d
```

The app will be up at `http://localhost:3000` with SQLite data persisted in the `sqlite_data` volume.

## API Endpoints

- `GET /api/notes` — Get all notes (sorted by `updated_at DESC`)
- `GET /api/notes/:id` — Get one note by ID
- `POST /api/notes` — Create a note (`{ title, content }`)
- `PUT /api/notes/:id` — Update a note (`{ title, content }`)
- `DELETE /api/notes/:id` — Delete a note

## Development Process

Here are a few places where I used AI tools to speed things up, along with what I changed after testing:

1. **Serving the Vue build from Express**
   - **Prompt:** "How do I serve a Vite `dist` folder from Express alongside `/api/notes` routes on the same port?"
   - **AI Output:** Suggested `app.use(express.static(distPath))` and a wildcard `app.get('*', ...)` returning `index.html`.
   - **Modification:** Added an early `if (req.path.startsWith('/api')) return next();` check and wrapped the static setup in `fs.existsSync(distPath)`.
   - **Why:** Without the `/api` check, mistyped API routes would return `index.html` instead of a 404 JSON response, and the `existsSync` check lets the backend start even if `frontend/dist` hasn't been built yet.

2. **SQLite timestamp sorting & display**
   - **Prompt:** "Write a `PUT /api/notes/:id` route in `better-sqlite3` that updates `updated_at` and format it in Vue."
   - **AI Output:** Used `updated_at = CURRENT_TIMESTAMP` in SQLite and passed the string directly into `new Date(ts)` in Vue.
   - **Modification:** Normalized SQLite's `YYYY-MM-DD HH:MM:SS` UTC string to ISO format (`YYYY-MM-DDTHH:MM:SSZ`) before passing it to `new Date()`, and added `, id DESC` to the `ORDER BY` clause.
   - **Why:** `new Date()` without the `T` and `Z` parsed inconsistently across browsers, and adding `id DESC` keeps the order predictable when two notes are edited in the same second.

3. **Delete confirmation modal**
   - **Prompt:** "Create a Tailwind dark-mode confirmation modal in Vue 3 to replace `window.confirm()` when deleting a note."
   - **AI Output:** Generated a basic modal bound to a `noteToDelete` ref.
   - **Modification:** Added a `deleting` flag to disable the buttons while the `DELETE` request is in flight, and cleared `editingId` if the deleted note happened to be open in the sidebar editor.
   - **Why:** Prevents double-clicks from firing duplicate `DELETE` calls and avoids leaving a deleted note's ID stuck in the edit form.
