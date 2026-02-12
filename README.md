# Alber Music (Spotify-style personal web app)

Dark Spotify-inspired app using Next.js + TSX.

## ✅ Current features
- Dark UI + player
- Search + library view
- Upload your own songs
- Seed Hindi/Kannada/English vibe tracks
- Like songs (localStorage)
- Recently played (localStorage)
- Up-next queue + recommendations
- Admin login gate for uploads

## Run locally

```bash
cd /home/ankit/.openclaw/workspace/alber-spotify
npm install
npm run dev
```

Open: http://localhost:3000

---

## Cloud-ready mode (Supabase + Vercel)

This app supports **two modes**:
1. **Local mode (default):** JSON metadata + local uploads
2. **Cloud mode:** Supabase DB + Supabase Storage

If these env vars are present, cloud mode is used:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`

### Setup steps

1. Create a Supabase project
2. Create a public storage bucket named `songs` (or your chosen name)
3. In SQL editor, run `supabase.sql`
4. Set env vars in Vercel project settings:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
   - `AUTH_TOKEN`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET`
5. Deploy to Vercel:
   - push this repo to GitHub
   - import into Vercel

### Important
- Do not expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code.
- This app keeps it server-only via API routes.

## File map
- `src/app/page.tsx` → main UI
- `src/app/globals.css` → global CSS
- `src/app/api/songs/route.ts` → songs API
- `src/app/api/upload/route.ts` → upload API
- `src/lib/catalog.ts` → local/cloud catalog abstraction
- `src/lib/cloud.ts` → Supabase client config
- `supabase.sql` → DB schema bootstrap

## Legal note
- Use your own songs or properly licensed/royalty-free tracks.
- Don’t copy Spotify trademark/logo/assets exactly.
