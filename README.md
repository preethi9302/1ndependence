# @around.chennai auto-post

Runs on GitHub Actions every 30 minutes, started by a Google Apps Script timer: reads news channels,
picks one story, makes a card and posts it.

- Rules: `RULES.md`. Channels: `sources.json`. One run: `run.mjs`.
- Test without posting: Actions > autopost > Run workflow (publish: no). The card is attached to the run.
- Post once: Run workflow with publish: yes.
- Post automatically: add the repository variable `PUBLISH` = `true`. Delete it to stop.

Secrets (Settings > Secrets and variables > Actions): META_PAGE_TOKEN, IG_USER_ID, GEMINI_API_KEY,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, SHEET_WEBHOOK_URL, SHEET_SECRET.
