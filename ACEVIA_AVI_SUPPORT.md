# Avi and Help & Support

The assistant is available through the floating Acevia launcher. It is hidden during active interviews and timed assessments. The expanded view loads the animated SVG companion on demand. Support is also available from the landing footer, account menu and settings.

## Configuration

The API uses the existing `AZURE_FOUNDRY_ENDPOINT`, `AZURE_FOUNDRY_API_KEY` and `AZURE_FOUNDRY_DEPLOYMENT` settings. When Azure is unconfigured it can use `GEMINI_API_KEY` and optional `AVI_GEMINI_MODEL`. No provider key belongs in a Vite variable.

Optional settings

- `AVI_REQUESTS_PER_HOUR` defaults to 40 per user or guest IP per server instance.
- `SUPPORT_EMAIL` defaults to acevia.support@gmail.com.
- `SUPPORT_ADMIN_EMAIL` identifies a verified administrator. If absent, the existing `MANUAL_PAYMENT_ADMIN_EMAIL` is used.
- Notifications reuse the existing mail provider configuration, including `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, or the existing Brevo configuration. A saved ticket remains available if notification fails.

Restart the backend after updating environment settings. Configure `VITE_API_URL` to the API origin in deployments where the frontend and backend have different origins. MongoDB stores conversations and private support attachments.

## API

All paths are under `/api/avi`.

- POST `/chat` streams newline-delimited JSON.
- GET, DELETE `/conversations` lists or clears the authenticated user's history.
- GET, PATCH, DELETE `/conversations/:id` reads, renames or deletes an owned conversation.
- GET `/support/config` returns the public support address and access indicator.
- POST, GET `/support/tickets` creates a report or lists the authenticated user's reports.
- GET `/support/attachment/:id` downloads an owned or administrator-authorized screenshot.
- GET `/support/admin`, PATCH `/support/admin/:id`, POST `/support/admin/:id/retry` require a verified administrator.

Rate limits are in memory and apply per instance. A multi-instance deployment should use a shared limiter. Guest reports cannot be retrieved through My Support Requests because they have no authenticated owner.
