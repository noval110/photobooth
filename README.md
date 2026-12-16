# AngelicaStudio

> Capture your moments, create your memories.

AngelicaStudio is a browser photobooth. Pick a template (or upload your own design), take your photos with your webcam on a countdown, style them (filter, background, caption) and download a full-resolution PNG or JPG.

Everything runs **client-side**: no backend, no database, no uploads. Photos live in memory for the current tab only.

## Features

| Step | What you can do |
| --- | --- |
| **Landing** (`/`) | Hero with a stack of live-rendered themes, a ticker of real theme captions (each in its theme's font), **Eight universes** bento (one tile per category, opening the studio already filtered), a carousel of Popular/New themes that starts the booth directly, how it works, privacy notes |
| **Theme Studio** (`/templates`) | 32 original themes across 8 categories (Superhero, K-Pop & Idol, Anime & Manga, Y2K Aesthetic, Vintage & Retro, Cute & Kawaii, Dark & Cinematic, Seasonal & Special). Search, category filters with live counts, featured collections, New/Popular badges, sticky selection bar. Filter and search live in the URL (`?category=kpop&q=idol`) so they survive back/forward and can be shared |
| **Your own template** (`/custom`) | Upload a PNG/JPG/WebP design (for example a Canva export), place 1–4 photo slots on it, preview it with sample photos, and use it like any built-in theme. See below |
| **Camera Studio** (`/booth`) | Webcam permission flow, mirrored live preview with a framing guide that matches the crop of the slot being shot, camera picker (when there are 2+ cameras), 3/5/10 s countdown, one shot per slot (4 for built-in themes, 1–4 for your own), per-photo retake, retake all, cancel (button or `Esc`), `Space` to start |
| **Editor** (`/editor`) | Live canvas preview, 5 filters, background swatches + custom colour + transparent, caption with 7 fonts (incl. comic, neon, pixel) / alignment / colour / 32-char limit and auto-fit, **Character Sticker Studio** (see below), reset |
| **Result** (`/result`) | Shows the exact rendered PNG, Download PNG / JPG (`AngelicaStudio-YYYYMMDD-HHMMSS.ext`), success feedback, retake, new session |

Other details:
- Photos are captured at the camera's native resolution, **unmirrored** (the preview is mirrored only for the selfie feel).
- Exports are rendered at 2× or more, sized so photos are not upscaled (e.g. 1600×4800 for a strip with a 1080p webcam).
- The editor preview, gallery previews and downloads all use **one renderer** (`canvasService.renderComposition`), so the preview matches the export.
- Camera tracks stop as soon as you leave the Camera Studio, and when you switch cameras.
- Refreshing the page clears photos (they're never stored). The app explains this and keeps your template and style choices (in `sessionStorage`).

## Your own template

The **Your Own Template** card at the top of the Theme Studio opens a four-stage flow at `/custom`:

1. **Upload design.** PNG, JPG/JPEG or WebP up to 10 MB, at least 300 px on the short side. Drop a file, browse, or paste with Ctrl/Cmd+V. The type is checked from the file's signature, not its name, so a renamed GIF or text file is rejected with a clear message. Designs larger than 4800 px are scaled down, and EXIF orientation is applied. This stage shows the preview, pixel size, file size, whether the design has transparency, and how many photo holes were found. Replace and Remove are always available.
2. **Photo slots.** A visual editor over the real renderer. Drag a slot to move it. Drag any of its 8 handles to resize: Shift keeps the shape, and Alt turns off snapping to the canvas and the other slots. `Esc` cancels a drag. With the keyboard, arrow keys move, Alt+arrows resize, Shift takes bigger steps and Delete removes. The side panel has exact X/Y/W/H fields (px) and up/down buttons for the capture order. Choose 1–4 photos, add or delete slots, or **auto-arrange** them as a column, row or grid inside a **photo area** (the composition area) that you can move and resize. Transparent PNGs get one slot per detected hole automatically, and "Fit to transparent areas" restores them.
3. **Preview.** The export renderer draws your design with sample photos and runs checks for slots hidden under a solid part of a frame, overlapping slots and very small slots. Once you've taken photos, they replace the samples.
4. **Use template.** Name the template and go to the Camera Studio. It becomes the session's template: the camera takes one photo per slot (photo N fills slot N), and the editor, stickers and downloads work as they do for built-in themes.

**Two modes** (chosen automatically, switchable at any time):

| Mode | Layer order | For |
| --- | --- | --- |
| **Transparent frame** | background colour → photos → your design → caption → stickers | PNG/WebP with see-through holes. Photos show through the transparent areas, and your decorations stay on top |
| **Background** | background colour → your design → photos → caption → stickers | Opaque PNG, JPG or WebP. Photos are cover-cropped into their slots on top of the design |

Slots are stored as normalized rectangles (`{ id: "slot-1", x, y, width, height }`, all 0–1), so one layout drives the editor overlay, the previews and the export. Downloads are exactly the design's pixel size. In the editor, the "As designed" background keeps the design's transparent areas in PNG exports (JPG fills them with white).

**Privacy and storage:** the design is decoded in the browser and kept in memory (`services/customTemplateStore.ts`). It is never uploaded and never written to web storage. Its Blob URL and decoded bitmaps are released when you replace or remove it. Only the small slot layout is kept in `sessionStorage`, so after a refresh you're asked to upload the same file again and your slots come back. One custom template is kept per tab. Saving designs in IndexedDB is a possible follow-up.

## Character Sticker Studio

The **Stickers** tab in the editor adds illustrated characters and comic effects on top of the photo.

| Collection | What's inside |
| --- | --- |
| Superheroes | Threadrunner (teal thread slinger), Eclipse (navy and gold vigilante), Orbit (cosmic hero), Rocket Rae (jetpack pilot) |
| Anime | Hana, Ren, Yuki, each with three expressions and poses |
| Gaming | Sir Pip (knight), Mira (mage), Kit (ranger), Bloop (slime mascot) |
| Comic FX | POW!, BOOM!, WHAM!, lightning, impact, web splat, OMG!, LET'S GO!, HMM… |
| Cute | Bao, Kumo, Boba, Dino in a soft 3D style |
| My uploads | Your own character images (PNG, WebP, JPEG, GIF, AVIF), kept in memory on this device only |

**Interactions:** tap a character to add it. Then drag to move, use the corner handle to resize, and the top handle to rotate (it snaps to upright; hold Shift for 15° steps). The floating toolbar duplicates, changes layer order, flips and deletes. The panel has size and rotation sliders, nudge buttons (so nothing requires dragging), a layer list, and the keyboard shortcuts: arrows move, `+`/`-` resize, `[`/`]` rotate, Page Up/Down change the layer, Ctrl+D duplicates, Delete removes.

**Rendering:** placed stickers are stored resolution-independently: centre, size relative to the template's short side, rotation and flip. One function (`drawStickers` in `canvasService`) draws them for both the live preview and the PNG/JPG export, so the download matches the editor. Transparency, aspect ratio, position, rotation and layer order are preserved.

### Sticker artwork

All built-in artwork is original. The heroes have their own costumes, emblems and silhouettes, with no franchise characters, logos or likenesses. It is drawn in code and generated as die-cut SVGs (transparent, white border, soft shadow):

```bash
npm run stickers     # scripts/stickers/* → public/stickers/<collection>/<id>.svg + src/data/stickerManifest.ts
```

SVG keeps edges crisp at any export size. The comic lettering embeds its font, because an SVG drawn as an image can't use the page's web fonts.

To add artwork you own or have licensed (transparent PNG/WebP, or SVG), put it in `public/stickers/licensed/` and register it in `EXTRA_STICKERS` / `EXTRA_CHARACTERS` in `src/data/stickers.ts`. It then appears in its collection and renders into exports like the built-ins.

## Getting started

Requirements: Node.js 20+ and a Chromium browser (Chrome or Edge).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run typecheck` | TypeScript project check |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run test:e2e` | End-to-end QA against a running dev server (see below) |
| `npm run test:e2e:custom` | End-to-end QA of the custom template flow (upload, slot editor, both modes, capture, export) |
| `npm run stickers` | Regenerate the built-in sticker artwork + manifest (needs Chrome) |

## Testing the webcam

1. Run `npm run dev` and open **http://localhost:5173** in Chrome or Edge. Browsers only allow camera access on `https://` or `localhost`; a LAN IP over plain `http://` will be blocked.
2. Go to **Start Photobooth → pick a template → Continue**. Click **Allow** when the browser asks for the camera.
3. Press **Start Capture** (or `Space`). Four photos are taken with a countdown. Retake any photo from its thumbnail.
4. To check the error states: block the camera in the address-bar camera icon and reload (**Camera access is blocked**), or open the studio while Zoom/Teams holds the camera (**Your camera is busy**).
5. When you leave the studio, the camera light should turn off.

### Automated end-to-end test

`scripts/e2e.mjs` drives your installed Chrome with a **fake webcam** (`--use-fake-device-for-media-stream`) and checks the whole journey: landing (universe tiles open the filtered studio, theme carousel next/previous/looping/announcements, no overflow with reduced motion), theme studio (all 32 themes, keyboard order matches visual order, every category filter, search incl. fast typing and empty state, featured collections, selection persistence after reload), permission and error states, camera cleanup, countdown timing, the 4-photo sequence, retakes, filter/background/text pixels, caption containment, export dimensions, PNG/JPG files, transparency, character stickers (artwork loads, add/drag/resize/rotate, keyboard, slider and nudge, duplicate, layer order, flip, delete, upload + rejection, aspect ratio, transparency, preview matches export), session recovery, routing and layouts at 1440/1024/768/390 px.

```bash
npm run dev                     # terminal 1
npm run test:e2e                # terminal 2 (BROWSER_CHANNEL=msedge to use Edge, HEADED=1 to watch)
```

`scripts/e2e-custom.mjs` covers "Your own template": file validation (wrong type, renamed file, over 10 MB, too small), hole detection, Blob URL revocation on replace, slot drag/resize/keyboard/fields, `Esc` cancel, photo count 1–4, slot order, photo area and auto-arrange, both modes, capturing the configured number of photos, preview-vs-export match, export size, frame-on-top and transparency pixels in PNG/JPG, reload behaviour, built-in themes afterwards, and layouts at 390/768 px.

Screenshots and downloaded files go to `test-results/`.

## Project structure

```text
src/
├── components/
│   ├── camera/      CameraPreview, CameraSelector, CountdownOverlay, CaptureProgress, PhotoThumbnail, PermissionState
│   ├── custom/      CustomTemplateCard (entry), DesignDropzone, DesignDetails, SetupSteps, SlotCanvas (drag/resize), SlotPanel, ModePicker
│   ├── common/      Button, CompositionCanvas, SegmentedControl, SessionRecovery, StatePanel, Toast
│   ├── editor/      PhotoCanvasPreview, FilterSelector, BackgroundSelector, TextEditor, EditorTabs, EditorToolbar, Swatch
│   ├── stickers/    StickerStudio (sticker tab), StickerLayer (on-canvas drag/resize/rotate)
│   ├── landing/     ThemeUniverses (category bento)
│   ├── layout/      Navbar, FlowHeader (step indicator), Footer, Logo, PageContainer/SectionHeader
│   ├── result/      ResultPreview, DownloadButton, SuccessFeedback
│   └── template/    ThemeCard, ThemeArtwork, TemplatePreview, CategoryNav, ThemeSearch, FeaturedCollections, SelectionBar, TemplateRail
├── context/BoothContext.tsx    session state (Context + useReducer)
├── data/
│   ├── templates.ts            TEMPLATES registry, categories, search/filter helpers, featured collections
│   ├── customTemplate.ts       custom template config → PhotoTemplate, slot layout/arrange helpers, checks
│   ├── themes/                 one file per category (superhero.ts, kpop.ts, …) + builders.ts (layout helpers)
│   ├── templateAssets.ts       optional template ID → artwork image mapping
│   ├── stickers.ts             sticker collections, lookups, licensed-artwork slot, placement geometry
│   ├── stickerManifest.ts      generated: built-in characters + sticker asset mapping
│   └── editorOptions.ts        filters, fonts, colours
├── hooks/                      useCamera, useCountdown, useCapture, useDecodedPhotos
├── pages/                      Home, Template, CustomTemplate, Booth, Editor, Result
├── services/                   cameraService, captureService, canvasService (renderer + export), stickerStore (uploads, image cache), customTemplateStore (uploaded designs: validation, decoding, analysis)
├── types/                      shared types
└── utils/                      imageUtils (cover crop, contrast, download), placeholders (preview art), rectGeometry (move/resize/snap)
```

### Adding a theme

Add a `theme({...})` entry to the category file in `src/data/themes/` (e.g. `kpop.ts`). Author it in base pixels; the helpers in `builders.ts` (`px`, `slot`, `stacked`, `grid`, `row`, `panel`, `archClip`, `chamferClip`, `skewClip`, `label`) convert to the renderer's 0–1 coordinates. Each theme defines:

- `id`, `name`, `category` (plus optional `alsoIn` for a second category), `description`, `tags` (used by search), optional `badge: "new" | "popular"`
- size, `background` (solid or linear/radial gradient), and `ink` (default caption colour)
- 4 photo `slots`: optionally tilted (`rotate`), clipped to any polygon (`clip`: comic panels, arches, chamfers, skews), or with their own `borderColor`
- `photo` style (radius, border, glow, shadow, offset shadow) and an optional polaroid-style `frame`
- `decorations`, drawn `back` (behind photos) or `front` (stickers that overlap photos): patterns (halftone, rays, grid, web, stripes, waves, checker, confetti, scanlines, grain, scratches…), action `burst`s, speech `bubble`s, balloons, bunting, clouds, rainbows, moons, flowers, film `sprockets`, polygons, and `label`s with `{date}`/`{stamp}`/`{year}` tokens and stroke/glow/shadow/gradient effects
- a caption `text` area (with optional effects/uppercase) and caption defaults
- `card` colours for the gallery (`stage`, `accent`) and optional `preview` settings (sample filter and which sample portraits to show)

The renderer, gallery, search, category counts, camera framing guide and editor pick it up automatically.

### Theme artwork and licensed characters

Gallery previews are rendered live from the theme definition, so every theme always has a preview that matches the real export, and there are no broken images.

To show designed artwork instead, put an image in `public/templates/<category>/<template-id>.webp` and register it in `src/data/templateAssets.ts`. If the file is missing or fails to load, the card falls back to the rendered preview.

The superhero themes (**Web Hero**, **Dark Vigilante**, **Cosmic Guardian**, **Speed Force**) are original concepts: generic comic colours, abstract web/searchlight/speed motifs, no franchise logos, costumes or character likenesses. If you hold the rights to official character artwork, register it through `templateAssets.ts`. Only add artwork that is original or that you're licensed to use.

## Deploying to Vercel

The app is a static SPA. `vercel.json` rewrites all routes to `index.html` so deep links like `/booth` work.

```bash
npm i -g vercel
vercel          # framework: Vite, build: npm run build, output: dist
```

Vercel serves over HTTPS, which the webcam requires.

## Known limitations

- **Browsers**: built and tested for Chrome/Edge. Filters use `CanvasRenderingContext2D.filter`. Where that's unsupported (some Safari versions), photos export unfiltered and the editor shows a notice.
- **Session**: photos exist only in the current tab's memory. A refresh, or closing the tab, discards them (by design, for privacy).
- **Captions**: one caption per template, in its predefined area (no freeform text boxes). On your own design it sits in a band along the bottom.
- **Your own template**: one per tab. The design lives in memory, so a refresh asks you to upload it again (the slot layout is kept). Slots are rectangles; in frame mode, the design's own shapes mask them.
- **Stickers**: uploads live in memory only, so they disappear on reload (built-in stickers are restored). Changing template clears placed stickers, because positions and sizes are relative to the template.
- **Mirroring**: saved photos are always unmirrored. There is no toggle to save mirrored photos.
- **Mobile**: works with the front camera, but the experience is designed for laptops and desktops.
