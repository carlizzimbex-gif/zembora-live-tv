# Zembora Media Storage

## Confirmed workstation profile (4 December 2026)
The administrator's screenshot shows:
- Windows internal volume C: 188 GB total, 15.3 GB free.
- Windows internal volume D: 49.6 GB total, 41.0 GB free.
- A future removable external disk of 1 TB is planned; its drive letter is not known yet.

These figures are a point-in-time snapshot and must be refreshed by the desktop app. Do not assume the external disk will always be E: or any other fixed letter.

## Storage policy
- C: is reserved for Windows, application installation and small application data. Do not use it as the default video archive because only 15.3 GB was free in the supplied screenshot.
- D: is the current internal working/archive volume. Create the ZemboraMedia folder there only after checking available space; warn the administrator that it has 41 GB free in the supplied snapshot.
- The planned 1 TB external disk is the preferred bulk archive for films, TV series, programs and recorded broadcasts once connected and detected.
- Keep the application database, settings and temporary upload chunks in the user's application data folder or on D:, never on a removable disk as the only copy.
- Before copying, recording or downloading, re-check free space and require confirmation when space is low.

## Desktop local archive
The Electron desktop application uses a privileged main-process file service exposed through a narrow preload bridge. The renderer never receives unrestricted Node.js or filesystem access.

The desktop bridge exposes volume discovery (including removable-drive type, capacity and free space), folder selection and media scanning. Windows volume discovery uses the operating system's logical-disk inventory; the app must refresh it when the storage screen opens and after a disk is connected or removed.

The media scanner indexes common video formats without deleting or moving originals. Persist a local SQLite catalog containing:
- stable media ID
- original file path and filename
- size, duration, checksum and modification time
- disk volume identity / display label
- scan and availability state
- optional remote provider asset/playback IDs

A path is not a durable identity: drive letters can change and removable drives can be disconnected. Revalidate the volume and file before playback, copying or publishing. Do not automatically delete catalog entries when a disk is offline.

## Suggested folder layout
ZemboraMedia/
  Library/Films/
  Library/TV/Series/Season-01/
  Library/MusicVideos/
  Library/Programs/
  Recordings/Live/
  Exports/
  Backups/

Allow separate destinations on D: and the external disk. Keep app settings/catalog in the user's application data directory, not inside a removable drive.

## Publishing workflow
1. Select an item from the local archive.
2. Confirm the user has distribution rights and select Publish.
3. Request a direct upload URL from the server/provider.
4. Upload the selected file to the streaming provider (resumable upload where supported).
5. Track processing/webhook status and playback readiness.
6. Publish metadata and playback reference to the app.
7. Keep the original file untouched on the local disk.

The browser/mobile apps must never attempt to read arbitrary paths on the administrator's PC. They use authenticated APIs and provider playback URLs only.

## Reliability
- Show disk online/offline and free space.
- Warn before external disk removal during active copy/upload/recording.
- Use temporary files and atomic rename for copies.
- Never delete source media after a successful upload unless the admin explicitly requests it.
- Back up the local catalog and configuration separately from the media archive.

## Rights and compliance
Only publish films, television programs and music for which the channel owner has the necessary distribution/broadcast rights. A local archive does not itself grant public streaming rights.
