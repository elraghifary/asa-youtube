# Asa

A YouTube-style player for iPhone that only shows the channels and videos you allow.

- `/` player (PWA): home feed, channel pages, locked player. Add it to the iPhone home screen from Safari: Share → Add to Home Screen.
- `/parents` page: paste a channel, playlist or video link, rename, switch items on/off, reorder, delete. Behind a password login page.

Design decisions: `docs/asa-youtube-design.md`.

## Environment

| Variable | Required | What it does |
| --- | --- | --- |
| `PARENT_PASSWORD` | yes | Password for `/parents`. Use a long one. |
| `BLOB_READ_WRITE_TOKEN` | on Vercel | Set automatically when a Vercel Blob store is connected. Without it the list is saved to `.data/allowlist.json` (local dev only). |
| `YOUTUBE_API_KEY` | no | YouTube Data API v3 key. Without it each channel shows only its newest 15 videos (RSS feed). |

## Run locally

```sh
echo 'PARENT_PASSWORD=change-me' > .env.local
npm install
npm run dev
node --experimental-strip-types scripts/check.ts   # link parser + next-video order
```

## Deploy

```sh
vercel link
vercel blob create-store asa-allowlist --access private   # connects to the linked project and sets the Blob env vars
vercel env add PARENT_PASSWORD production
vercel env add YOUTUBE_API_KEY production   # optional
vercel --prod
```

## How the player is locked

- YouTube's own controls are hidden; a transparent layer over the video turns every tap into play/pause, so nothing inside the YouTube frame (title, logo, end screen, other videos) can be tapped.
- When a video ends, the next one from the list plays automatically (same channel, oldest to newest, then the next item in dashboard order; already-watched videos are skipped).
- A video YouTube refuses to play shows a message and is skipped.
- Leaving the player: tap the Asa logo three times within one second.
