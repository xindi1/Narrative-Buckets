# Narrative Buckets PWA

Files included:
- index.html
- styles.css
- app.js
- manifest.json
- service-worker.js

## What it does
- Stores short 1–2 paragraph entries
- Organizes them into customizable buckets
- Supports search, filter, export/import
- Includes a translation workspace
- Reads entries aloud using the browser's Speech Synthesis API

## Important note about translation
Voice works entirely in-browser.

Translation requires a LibreTranslate-compatible endpoint that you enter in Settings.
That is intentional so the app remains flexible and does not hard-code an unreliable public service or require your API key to be embedded in the shipped files.

## Deploy
Upload the full folder contents to GitHub Pages or any static host.
