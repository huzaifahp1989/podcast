## Diagnosis
- Uploads are stored per origin. `http://localhost:5173` (dev) and `http://localhost:4173` (preview) have separate `localStorage`.
- `listUploads` reads Firebase when configured, otherwise falls back to `localStorage` (src/lib/dataApi.ts:488). If you uploaded only on 5173, preview at 4173 still shows its old `localStorage` contents (including demos).
- Demo fallback generation on the videos page was removed, and sample filtering is in place (src/pages/Video.tsx:27–35, 55). However, preview still has previously seeded demo entries in its own `localStorage`.
- A cross-port sync helper exists to pull data from the other port via an iframe/message bridge (src/components/StorageSync.tsx, src/pages/StorageBridge.tsx), but it requires the other port to be running when preview loads.

## Plan
1. Clear stale preview storage
- Programmatically clear preview-only demo entries by removing known sample IDs/titles and picsum thumbnails on app start (src/App.tsx:18–37 already does this).
- Additionally add a one-time hard clear of preview `localStorage['uploads']` if still detected as demo-heavy.

2. Ensure cross-port sync runs
- Start the dev server (`5173`) and visit preview (`4173`) so the iframe bridge can request real uploads and copy them over automatically.
- Verify the message bridge loads from `/bridge` and updates `uploads`, `custom_speakers`, `favorite_uploads`, `playlist_uploads`.

3. Add manual import as fallback (Admin)
- Add an Admin action to import uploads from a pasted JSON string or from the other origin via a button, so preview can be populated even if the other port isn’t running.

4. Optional: Migrate to Firebase-backed persistence
- Configure `VITE_FIREBASE_*` env vars in `.env` so `getDb()` returns a real Firestore instance (src/lib/firebase.ts:20–27). All uploads then read/write from a single backend, eliminating origin-specific storage.

5. Verification
- Rebuild and preview to refresh hashed assets.
- Open `http://localhost:4173/` with filters set to `All` and confirm only your uploads appear.
- Test adding a new YouTube video on `/upload` and see it appear in the videos grid.

## Notes
- Current code already filters and cleans demo artifacts; the remaining issue is preview’s independent `localStorage` contents. The above steps will unify data or clear stale entries to resolve the discrepancy.