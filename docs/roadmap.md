# Implementation roadmap

1. Initial monorepo, brand and UI shell (this commit).
2. Supabase project, authentication, admin bootstrap and RLS verification.
3. Desktop local media catalog, disk detection, import/copy and backup controls.
4. Streaming provider integration: direct uploads, live ingest, playback and webhooks.
5. Viewer features: schedule, comments, likes, moderation and notifications.
6. Promotion request workflow and admin operations dashboard.
7. Expo Android/iOS integration and device camera/microphone permissions.
8. Windows installer, signing, clean-machine tests and release.
9. Production security, load, rights-management and cost review.


## Current execution status
- [x] Local Windows volume discovery and media folder scan
- [x] Persistent local media index
- [x] Viewer email/password sign-in and registration UI (requires Supabase project credentials)
- [x] Hide the local media studio from non-admin accounts in the UI; database RLS remains the security boundary
- [ ] Verify the initial admin account in the dedicated Supabase project
- [ ] Add admin CRUD for catalog metadata, schedules, and live sessions
- [ ] Add Mux upload/live integration and webhook processing
- [ ] Wire public playback, comments, likes and promotion requests
- [ ] Finish mobile client and build/test Windows installer
