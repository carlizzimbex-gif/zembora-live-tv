# Zembora Live TV

A broadcast-style streaming platform with an administrator-controlled channel, viewer accounts, a local media archive and a cloud streaming layer.

## Product rules
- Only the administrator can create live broadcasts, upload/publish media and manage the programme schedule.
- Registered viewers can watch, like and comment.
- Viewers cannot upload videos, broadcast, send private messages or chat with each other.
- Promotion requests are sent to the administration for review.

## Architecture
- Web: Next.js 15 on Vercel.
- Database: dedicated Neon PostgreSQL project (zembora).
- Authentication: Clerk. Production keys and Google OAuth still need configuration.
- Live and video processing: Mux integration is implemented in code but provider credentials and end-to-end tests are still required.
- Media archive: Cloudflare R2 integration is implemented in code but bucket credentials, public playback domain and browser CORS still need configuration.
- Windows: Electron desktop shell for local drive discovery, library-folder selection, folder creation and safe media indexing.
- Mobile: Expo application scaffold for Android and iOS; production authentication and streaming playback remain to be completed.

## Local media archive
The Windows app detects mounted volumes at runtime, reports total/free capacity, lets the administrator choose a library root, creates a Zembora folder tree and scans common video formats. Scanning does not modify or delete originals. A removable 1 TB disk is detected when connected; its drive letter is not hard-coded.

The workstation snapshot from 4 December 2026 showed C: 188 GB total / 15.3 GB free and D: 49.6 GB total / 41 GB free. These are historical values only. Re-check capacity at runtime, avoid filling C:, and prefer the external disk for bulk media once connected.

Local disks are the original archive. To make a video available to viewers remotely, the administrator must explicitly publish it to the cloud media service. Browser and mobile apps must never access arbitrary local paths on the administrator's PC.

## Development
Requires Node.js 20+ and npm.

Run npm install, then npm run dev:web.

Desktop TypeScript check: npx tsc --noEmit -p apps/desktop/tsconfig.json

Build the Windows installer on a Windows runner with npm run build:desktop.

The GitHub Actions workflow .github/workflows/build-windows.yml builds the NSIS installer and uploads it as a workflow artifact. The artifact is temporary (14 days); it is not yet a signed public release.

## Production configuration still required
Set secrets directly in Vercel Project Settings → Environment Variables. Never commit them or paste them into chat.

- Clerk: CLERK_SECRET_KEY and production NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY; configure the production instance and Google OAuth.
- Mux: MUX_TOKEN_ID, MUX_TOKEN_SECRET, MUX_WEBHOOK_SECRET.
- Cloudflare R2: CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_BASE_URL; configure bucket CORS for browser PUT uploads.
- Neon: DATABASE_URL is already configured for all Vercel environments.

## Release readiness
The web deployment is live, and the Neon schema is installed. The platform is not yet production-complete: external credentials, Google login, R2 CORS, Mux webhook/live validation, Windows installer test, mobile builds and end-to-end playback still need to be completed. Administrator authorization is enforced server-side; do not bypass it or treat client role fields as trusted.