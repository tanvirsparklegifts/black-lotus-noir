# Deployment

## Environment variables

Configure these in the hosting provider's server-side environment settings:

- `PORT`: optional; defaults to 8787.
- `GEMINI_API_KEY`: required for Gemini interrogation and TTS. Keep secret.
- `GEMINI_TEXT_MODEL`: optional; defaults to `gemini-2.5-flash`.
- `GEMINI_TTS_MODEL`: optional; defaults to `gemini-2.5-flash-preview-tts`.
- `CLIENT_ORIGIN`: optional comma-separated allowed browser origins.

Do not add real credentials to GitHub, frontend environment variables, screenshots, or issue comments.

## Local development

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add the server-side Gemini key if available.
4. Run `npm run dev`.
5. Open the Vite URL shown in the terminal.

The app can generate a deterministic demo case without an AI key. Interrogation and voice require a valid server-side key.

## Production

Build with `npm run build`, then run `npm start`. The Express server serves the built frontend and API. Set the provider environment variables in the hosting dashboard, not in source control.

## Limitations before public launch

- Game state and transcript are currently held in browser memory; durable accounts and cloud saves are not implemented.
- Add authentication, per-player persistence, CSRF/origin strategy, and stronger abuse controls before allowing public accounts.
- Free hosting tiers may sleep, impose quotas, or change terms.
