# Reel Script Studio (Node.js version)

Same wizard UI as before, now backed by a small Express server. The Gemini
API key lives **only on the server** (in `.env`) — the browser never sees it.
The frontend calls `/api/generate` on your own server, and the server talks
to Gemini on its behalf.

```
reel-script-studio-node/
├── public/
│   ├── index.html      # wizard UI
│   ├── style.css
│   └── script.js        # calls /api/generate (no key here)
├── server.js             # Express app + Gemini proxy endpoint
├── package.json
├── .env.example           # copy to .env and add your key
└── .gitignore
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Then open `.env` and paste in your own key from
   https://aistudio.google.com/apikey — don't reuse a key from someone
   else's project.

3. Run it:
   ```bash
   npm start
   ```
   Then open http://localhost:3000

   For auto-restart on changes during development:
   ```bash
   npm run dev
   ```

## How the request flow works

1. Browser fills out the wizard → builds a prompt → `POST /api/generate { prompt }`
2. `server.js` receives it, attaches your `GEMINI_API_KEY` from `.env`, and
   calls Gemini (`gemini-2.0-flash`, falling back to `gemini-1.5-flash` on a
   503) server-side.
3. Server returns just the generated text back to the browser as `{ text }`.

The key never leaves the server, so it's safe to deploy this publicly — unlike
the original client-side version.

## Notes

- The "Agents only" access code (`JMRE2026` in `public/script.js`) is still a
  client-side UI gate only, not real authentication. It's fine for a soft
  deterrent but doesn't protect anything server-side. If you need real access
  control, add a login check in `server.js` and gate the `/api/generate`
  route on it.
- `.env` is in `.gitignore` — never commit your real key.
