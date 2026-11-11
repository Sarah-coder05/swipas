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
- The waitlist currently only saves to `localStorage` — see the `TODO` in
  `components/site/GwWaitlist.tsx` to post signups to a real backend.
- The site renders client-side only (it depends on window size, scroll and live clocks);
  the logo loader covers the page until it mounts.
