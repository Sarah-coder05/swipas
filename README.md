# Swipas — landing page (Next.js + TypeScript)

Converted from the bundled Claude Design export (`Swipas App Prototype.html`).

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

## Routes
- `/` — pre-launch page with the waitlist form
- `/live` — post-launch variant (closing section shows App Store / Google Play tiles)

## Layout
```
app/                 layout, pages, global CSS (styles/ split from the original <style> blocks)
components/ds/       design-system pieces: Button, NavBar, TextInput, SubNavPill, DownloadTile
components/site/     GwSite (scroll story), GwWaitlist, GwSwipeCap (slingshot human check)
components/phone/    GwPhone — the scroll-driven phone demo, IOSStatusBar
components/ui.tsx    shared app UI (icons, photos, avatars, sheets, tab bar)
components/discover.tsx  SwipeCard, DetailSheet
lib/                 data (listings/sellers), animation helpers, Web Audio sounds
public/              fonts (Saprona, Inter, Inter Tight, Phosphor icons) and images
```

## Notes
- Waitlist signups are saved to Supabase (project `swipas`, table `public.waitlist`) via
  `POST /api/waitlist` → the `join_waitlist` database function. The table has no public
  read/write access; view or export signups in the Supabase dashboard (Table Editor → waitlist).
  Optional env vars `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` override the built-in defaults.
- The site renders client-side only (it depends on window size, scroll and live clocks);
  the logo loader covers the page until it mounts.
