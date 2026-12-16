/**
 * AngelicaStudio end-to-end QA.
 *
 * Drives the installed Chrome (or Edge) with a FAKE webcam, so the real
 * getUserMedia → capture → canvas → download path runs without a person.
 *
 *   npm run dev            # in one terminal (http://localhost:5173)
 *   npm run test:e2e       # in another
 *
 * Env: BASE_URL (default http://localhost:5173), BROWSER_CHANNEL (chrome|msedge),
 *      SHOTS_DIR (screenshots, default ./test-results), HEADED=1 to watch.
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:5173";
const CHANNEL = process.env.BROWSER_CHANNEL ?? "chrome";
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? "test-results");
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
/** Polls until `fn` returns truthy (UI updates can land in a later frame/transition). */
async function waitUntil(fn, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 60));
  }
  return false;
}
let ignoreConsole = false;
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

// Software GL: without it, headless Chrome reports fake-camera <video> frames as 2×2.
const GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const FAKE_CAMERA_ARGS = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", ...GL_ARGS];

/** Instrumentation injected before any app code runs. */
const INSTRUMENT = () => {
  window.__streams = [];
  window.__events = [];
  const md = navigator.mediaDevices;
  if (md?.getUserMedia) {
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = async (c) => {
      window.__events.push({ t: performance.now(), type: "gum" });
      const s = await orig(c);
      window.__streams.push(s);
      return s;
    };
  }
  const origURL = URL.createObjectURL;
  URL.createObjectURL = (obj) => {
    if (obj instanceof Blob && obj.type === "image/jpeg") window.__events.push({ t: performance.now(), type: "capture" });
    return origURL(obj);
  };
  // The moment the frame is actually grabbed from the <video> (before JPEG encoding).
  const origDraw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (src, ...rest) {
    if (src instanceof HTMLVideoElement) window.__events.push({ t: performance.now(), type: "grab" });
    return origDraw.call(this, src, ...rest);
  };
  new MutationObserver((muts) => {
    for (const m of muts)
      for (const n of m.addedNodes) {
        if (!(n instanceof HTMLElement)) continue;
        const hits = n.classList.contains("animate-count") ? [n] : [...n.querySelectorAll(".animate-count")];
        for (const h of hits) window.__events.push({ t: performance.now(), type: "count", text: h.textContent });
      }
  }).observe(document, { childList: true, subtree: true });
};

const liveTracks = (page) =>
  page.evaluate(() => window.__streams.flatMap((s) => s.getTracks()).filter((t) => t.readyState === "live").length);

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

/** Reads PNG/JPEG dimensions straight from the file bytes. */
function imageInfo(buf) {
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { type: "png", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { type: "jpeg", height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return null;
}

/** Samples a pixel of a canvas/img by drawing it to a scratch canvas in-page. */
async function samplePixel(page, selector, fx, fy) {
  return page.evaluate(
    ({ selector, fx, fy }) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const w = el.naturalWidth || el.width;
      const h = el.naturalHeight || el.height;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(el, 0, 0);
      return Array.from(ctx.getImageData(Math.floor(fx * w), Math.floor(fy * h), 1, 1).data);
    },
    { selector, fx, fy },
  );
}

async function main() {
  const browser = await chromium.launch({ channel: CHANNEL, headless: !process.env.HEADED, args: FAKE_CAMERA_ARGS });
  const consoleErrors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await context.addInitScript(INSTRUMENT);
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && !ignoreConsole && consoleErrors.push(m.text()));
  page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));

  // ---------------------------------------------------------------- Landing
  await page.goto(BASE + "/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  check("Landing: hero heading", (await page.getByRole("heading", { level: 1 }).textContent()).includes("Your moments deserve a little magic."));
  await page.waitForTimeout(600);
  const heroCanvases = await page.locator("main canvas").count();
  check("Landing: template previews rendered by canvas", heroCanvases >= 6, `${heroCanvases} canvases`);
  const heroPixel = await samplePixel(page, "main canvas", 0.5, 0.01);
  check("Landing: preview canvas not blank", heroPixel && heroPixel[3] === 255, JSON.stringify(heroPixel));
  await page.screenshot({ path: path.join(SHOTS, "01-landing-1440.png"), fullPage: true });
  await page.getByRole("link", { name: "About" }).first().click();
  // Smooth scrolling over a long page can take a moment.
  const aboutVisible = await waitUntil(() =>
    page.evaluate(() => {
      const r = document.getElementById("about").getBoundingClientRect();
      return r.top < window.innerHeight && r.bottom > 0;
    }),
  );
  check("Landing: About nav scrolls to section", aboutVisible);

  // Theme roll call: captions come from the themes themselves.
  check("Landing: ticker shows theme captions", await page.getByText("my bias era", { exact: true }).first().isVisible());

  // Popular & new rail: buttons step one card, loop at the end, and report where they settled.
  const rail = page.getByRole("region", { name: "Popular and new themes" });
  const track = rail.getByRole("group", { name: "Themes" });
  const railLeft = () => track.evaluate((el) => el.scrollLeft);
  await rail.scrollIntoViewIfNeeded();
  const slides = await track.locator(":scope > [aria-roledescription=slide]").count();
  check("Landing: rail lists popular/new themes + an 'all themes' card", slides >= 10 && (await rail.getByRole("link", { name: /themes in the studio/ }).count()) === 1, `${slides} slides`);
  const badges = await rail.getByText(/^(Popular|New)$/).count();
  check("Landing: every rail theme carries a Popular/New badge", badges === slides - 1, `${badges} badges`);
  await rail.getByRole("button", { name: "Next theme" }).click();
  check("Landing: rail Next moves to the next theme", await waitUntil(async () => (await railLeft()) > 150), `${await railLeft()}px`);
  check(
    "Landing: rail announces the settled theme",
    await waitUntil(async () => /2 of \d+/.test((await rail.getByRole("status").textContent()) ?? "")),
    await rail.getByRole("status").textContent(),
  );
  await track.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
  await page.waitForTimeout(400);
  await rail.getByRole("button", { name: "Next theme" }).click();
  check("Landing: rail Next loops from the end back to the start", await waitUntil(async () => (await railLeft()) < 5), `${await railLeft()}px`);
  await rail.getByRole("button", { name: "Previous theme" }).click();
  check("Landing: rail Previous loops from the start to the end", await waitUntil(async () => track.evaluate((el) => el.scrollLeft >= el.scrollWidth - el.clientWidth - 2)));

  // Universes: one tile per category, each opening the studio pre-filtered.
  const universes = page.locator("#themes").getByRole("link");
  check("Landing: 8 universe tiles", (await universes.count()) === 8, `${await universes.count()}`);
  await universes.filter({ hasText: "K-Pop & Idol" }).click();
  await page.waitForURL("**/templates?category=kpop");
  const kpopCards = page.locator("[role=radiogroup]").getByRole("radio");
  check(
    "Landing: universe tile opens the studio filtered (K-Pop → 4 themes)",
    (await waitUntil(async () => (await kpopCards.count()) === 4)) && (await page.getByRole("button", { name: /K-Pop & Idol/ }).getAttribute("aria-pressed")) === "true",
    `${await kpopCards.count()}`,
  );
  await page.goBack();
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.locator("main").getByRole("link", { name: "Start Photobooth" }).first().click();
  await page.waitForURL("**/templates");
  check("Landing: Start Photobooth → /templates", page.url().endsWith("/templates"));

  // -------------------------------------------------------------- Templates
  const continueBtn = page.getByRole("button", { name: "Continue" });
  check("Templates: Continue disabled before selection", await continueBtn.isDisabled());
  check("Templates: hero title", (await page.getByRole("heading", { level: 1 }).textContent()).includes("Find your style."));
  const cards = page.locator("[role=radiogroup]").getByRole("radio");
  const catNav = page.getByRole("navigation", { name: "Theme categories" });
  check("Templates: 32 themes in gallery", (await cards.count()) === 32, `${await cards.count()}`);
  const galleryOrder = await page.evaluate(() => {
    const rects = [...document.querySelectorAll("[role=radiogroup] [role=radio]")].map((el) => el.getBoundingClientRect());
    return rects.every((r, i) => i === 0 || r.top > rects[i - 1].top + 1 || (Math.abs(r.top - rects[i - 1].top) <= 1 && r.left > rects[i - 1].left));
  });
  check("Templates: keyboard (DOM) order matches visual order", galleryOrder);
  const CATS = [
    ["Superhero", "superhero", "Web Hero"],
    ["K-Pop & Idol", "kpop", "Idol Night"],
    ["Anime & Manga", "anime", "Manga Panel"],
    ["Y2K Aesthetic", "y2k", "Chrome Dreams"],
    ["Vintage & Retro", "vintage", "Film Memories"],
    ["Cute & Kawaii", "kawaii", "Sticker Book"],
    ["Dark & Cinematic", "cinematic", "Noir Film"],
    ["Seasonal & Special", "seasonal", "Birthday Party"],
  ];
  for (const [label, id, sample] of CATS) {
    await catNav.getByRole("button", { name: new RegExp(`^${label.replace(/[&]/g, "\&")}`) }).click();
    await waitUntil(async () => page.url().includes(`category=${id}`) && (await cards.allTextContents()).every((n) => n.includes(label)));
    const names = await cards.allTextContents();
    const allInCat = names.every((n) => n.includes(label));
    check(`Templates: ${label} filter → 4 themes, URL ?category=${id}`, names.length === 4 && allInCat && page.url().includes(`category=${id}`), `${names.length}`);
    await page.getByRole("radio", { name: new RegExp(sample) }).click();
    check(`Templates: select ${sample}`, (await page.getByRole("radio", { name: new RegExp(sample) }).getAttribute("aria-checked")) === "true" && (await page.getByText(sample, { exact: true }).last().isVisible()));
  }
  await catNav.getByRole("button", { name: /^All Themes/ }).click();
  check("Templates: All Themes clears category from URL", !page.url().includes("category="));

  // Featured collection → filters gallery
  await page.getByRole("button", { name: /Superhero Universe/ }).click();
  await waitUntil(async () => page.url().includes("category=superhero") && (await cards.count()) === 4);
  check("Templates: featured collection filters to its category", page.url().includes("category=superhero") && (await cards.count()) === 4);
  await catNav.getByRole("button", { name: /^All Themes/ }).click();

  // Search
  const search = page.getByRole("searchbox", { name: /Search themes/ });
  await waitUntil(async () => (await cards.count()) === 32);
  await search.fill("idol");
  await waitUntil(async () => (await cards.count()) < 32 && page.url().includes("q=idol"));
  const idolNames = await cards.allTextContents();
  check("Templates: search 'idol' finds Idol Night", idolNames.some((n) => n.includes("Idol Night")) && idolNames.length < 32, `${idolNames.length} results`);
  check("Templates: search syncs to URL", page.url().includes("q=idol"));
  await search.fill("");
  await search.pressSequentially("chrome dreams", { delay: 0 });
  check("Templates: fast typing keeps every character", (await search.inputValue()) === "chrome dreams", await search.inputValue());
  await waitUntil(async () => (await cards.count()) === 1);
  check("Templates: multi-word search narrows to Chrome Dreams", (await cards.count()) === 1 && (await cards.first().textContent()).includes("Chrome Dreams"));
  await search.fill("retro");
  await catNav.getByRole("button", { name: /^Y2K Aesthetic/ }).click();
  await waitUntil(async () => page.url().includes("category=y2k") && (await cards.allTextContents()).every((n) => n.includes("Y2K")));
  const combo = await cards.allTextContents();
  check("Templates: search + category combine", combo.length >= 1 && combo.every((n) => n.includes("Y2K")), `${combo.length}`);
  await catNav.getByRole("button", { name: /^All Themes/ }).click();
  await search.fill("zzzz-nothing");
  await waitUntil(() => page.getByText("No themes match that").isVisible());
  check("Templates: empty search shows empty state", await page.getByText("No themes match that").isVisible());
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await waitUntil(async () => (await cards.count()) === 32);
  check("Templates: Clear search restores all themes", (await cards.count()) === 32 && (await search.inputValue()) === "");
  await search.fill("manga");
  await search.press("Escape");
  check("Templates: Escape clears search", (await search.inputValue()) === "");

  // Selection persists across a reload (sessionStorage) and Continue works
  await page.getByRole("radio", { name: /Pink Diary/ }).click();
  await page.reload();
  await page.getByRole("radio", { name: /Pink Diary/ }).waitFor();
  check("Templates: selected theme persists after reload", (await page.getByRole("radio", { name: /Pink Diary/ }).getAttribute("aria-checked")) === "true" && (await continueBtn.isEnabled()));
  await page.screenshot({ path: path.join(SHOTS, "02-templates-1440.png"), fullPage: true });
  await continueBtn.click();
  await page.waitForURL("**/booth");

  // ---------------------------------------------------------- Camera studio
  await page.getByText(/^Live/).waitFor({ timeout: 15000 });
  check("Booth: camera reaches Live state", true);
  const gumCalls = await page.evaluate(() => window.__events.filter((e) => e.type === "gum").length);
  check("Booth: single getUserMedia call (StrictMode-safe)", gumCalls === 1, `${gumCalls} calls`);
  check("Booth: exactly one live track", (await liveTracks(page)) === 1, `${await liveTracks(page)}`);
  const videoSize = await page.evaluate(() => {
    const v = document.querySelector("video");
    const cs = getComputedStyle(v);
    return { w: v.videoWidth, h: v.videoHeight, mirrored: `${cs.scale}|${cs.transform}` };
  });
  check("Booth: preview mirrored via CSS", /^-1 1|matrix\(-1/.test(videoSize.mirrored) || videoSize.mirrored.includes("matrix(-1"), videoSize.mirrored);

  // Start capture and double-click to try to cause duplicate captures.
  await page.evaluate(() => (window.__events = window.__events.filter((e) => e.type === "gum")));
  const start = page.getByRole("button", { name: "Start Capture" });
  // A double-click must not cancel or double-start; Space while running must be ignored.
  await start.dblclick();
  await page.keyboard.press("Space");
  await page.mouse.click(5, 5);
  await page.keyboard.press("Space");
  await page.getByText("Looking good!").waitFor({ timeout: 30000 });
  const ev = await page.evaluate(() => window.__events);
  const captures = ev.filter((e) => e.type === "capture");
  const counts = ev.filter((e) => e.type === "count");
  check("Booth: four photos captured, no duplicates", captures.length === 4, `${captures.length} captures`);
  check("Booth: countdown shows 3,2,1 per photo", counts.map((c) => c.text).join("") === "321321321321", counts.map((c) => c.text).join(""));
  const first = counts.slice(0, 3).map((c) => c.t);
  const tick1 = first[1] - first[0];
  const tick2 = first[2] - first[1];
  const grabs = ev.filter((e) => e.type === "grab");
  const toShot = grabs[0].t - first[0];
  check("Booth: countdown ticks are ~1s", Math.abs(tick1 - 1000) < 120 && Math.abs(tick2 - 1000) < 120, `${tick1.toFixed(0)}ms, ${tick2.toFixed(0)}ms`);
  check("Booth: frame grabbed ~3s after countdown starts", Math.abs(toShot - 3000) < 150, `${toShot.toFixed(0)}ms (JPEG ready at ${(captures[0].t - first[0]).toFixed(0)}ms)`);
  const thumbs = await page.locator("aside img").evaluateAll((imgs) => imgs.map((i) => ({ src: i.src, w: i.naturalWidth, h: i.naturalHeight })));
  check("Booth: 4 thumbnails shown", thumbs.length === 4);
  check(
    "Booth: photos use native video resolution",
    thumbs.every((t) => t.w === videoSize.w && t.h === videoSize.h),
    `video ${videoSize.w}×${videoSize.h}, photos ${thumbs.map((t) => `${t.w}×${t.h}`).join(", ")}`,
  );
  const progress = await page.getByRole("progressbar", { name: "Photos taken" }).getAttribute("aria-valuenow");
  check("Booth: progress shows 4/4", progress === "4");
  await page.screenshot({ path: path.join(SHOTS, "03-booth-complete-1440.png"), fullPage: true });

  // Individual retake: only photo 2 changes.
  await page.getByRole("button", { name: "Retake photo 2" }).click();
  await page.getByRole("button", { name: /Cancel/ }).waitFor();
  await page.waitForFunction(() => document.querySelectorAll("aside img").length === 4 && !document.querySelector(".animate-count") && ![...document.querySelectorAll("button")].some((b) => b.textContent.includes("Cancel")), null, { timeout: 15000 });
  const thumbs2 = await page.locator("aside img").evaluateAll((imgs) => imgs.map((i) => i.src));
  check(
    "Booth: individual retake replaces only that photo",
    thumbs2[1] !== thumbs[1].src && thumbs2[0] === thumbs[0].src && thumbs2[2] === thumbs[2].src && thumbs2[3] === thumbs[3].src,
  );
  ignoreConsole = true; // fetching a revoked blob: URL logs ERR_FILE_NOT_FOUND by design
  const oldUrlRevoked = await page.evaluate(async (u) => {
    try {
      await fetch(u);
      return false;
    } catch {
      return true;
    }
  }, thumbs[1].src);
  await page.waitForTimeout(100);
  ignoreConsole = false;
  check("Booth: replaced photo's object URL is revoked", oldUrlRevoked);

  // Cancel mid-countdown keeps the photos intact.
  await page.getByRole("button", { name: "Retake photo 3" }).click();
  await page.locator(".animate-count").first().waitFor();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(3500);
  const thumbs3 = await page.locator("aside img").evaluateAll((imgs) => imgs.map((i) => i.src));
  check("Booth: Esc cancels countdown without capturing", thumbs3.join() === thumbs2.join());

  // Countdown setting: 5s
  await page.getByRole("radio", { name: "5 seconds" }).click();
  await page.evaluate(() => (window.__events = []));
  await page.getByRole("button", { name: "Retake photo 4" }).click();
  await page.waitForFunction(() => window.__events.some((e) => e.type === "capture"), null, { timeout: 10000 });
  const ev5 = await page.evaluate(() => window.__events);
  const c5 = ev5.filter((e) => e.type === "count");
  check("Booth: 5s timer counts 5..1", c5.map((c) => c.text).join("") === "54321", c5.map((c) => c.text).join(""));
  check("Booth: 5s timer grabs frame at ~5s", Math.abs(ev5.find((e) => e.type === "grab").t - c5[0].t - 5000) < 150);
  await page.getByRole("radio", { name: "3 seconds" }).click();
  await page.waitForTimeout(1600);

  // Retake all
  await page.evaluate(() => (window.__events = []));
  await page.getByRole("button", { name: "Retake all" }).click();
  await page.waitForTimeout(300);
  const afterClear = await page.locator("aside img").count();
  check("Booth: Retake all clears photos and restarts", afterClear === 0, `${afterClear} thumbs right after`);
  await page.getByText("Looking good!").waitFor({ timeout: 30000 });
  check("Booth: Retake all captures 4 new photos", (await page.evaluate(() => window.__events.filter((e) => e.type === "capture").length)) === 4);

  // Leave studio → camera must be off.
  await page.getByRole("button", { name: "Continue to Editor" }).click();
  await page.waitForURL("**/editor");
  await page.waitForTimeout(300);
  check("Camera cleanup: all tracks stopped after leaving studio", (await liveTracks(page)) === 0, `${await liveTracks(page)} live`);

  // ----------------------------------------------------------------- Editor
  const previewSel = "section[aria-label=Preview] canvas";
  await page.locator(previewSel).waitFor();
  await page.waitForTimeout(500);
  const dims = await page.evaluate((sel) => {
    const c = document.querySelector(sel);
    return { w: c.width, h: c.height };
  }, previewSel);
  check("Editor: preview canvas keeps 1:3 strip ratio", Math.abs(dims.h / dims.w - 3) < 0.02, `${dims.w}×${dims.h}`);
  // Pink Diary slot 1 center ≈ (0.5, 0.186)
  const before = await samplePixel(page, previewSel, 0.5, 0.186);
  await page.getByRole("radio", { name: "Grayscale" }).click();
  await page.waitForTimeout(200);
  const gray = await samplePixel(page, previewSel, 0.5, 0.186);
  check("Editor: grayscale filter applied in preview", Math.max(...gray.slice(0, 3)) - Math.min(...gray.slice(0, 3)) <= 3, `${before} → ${gray}`);
  await page.getByRole("radio", { name: "Warm" }).click();
  await page.waitForTimeout(200);
  const warm = await samplePixel(page, previewSel, 0.5, 0.186);
  check("Editor: warm filter changes pixels", warm.join() !== before.join(), `${warm}`);

  await page.getByRole("tab", { name: "Background" }).click();
  // The preview repaints in rAF passes; under software GL that can take a few hundred ms, so poll.
  await page.getByRole("radio", { name: "Lavender" }).click();
  let bg;
  await waitUntil(async () => (bg = await samplePixel(page, previewSel, 0.02, 0.5)).slice(0, 3).join() === "228,221,243", 3000);
  check("Editor: lavender background applied", bg.slice(0, 3).join() === "228,221,243", `${bg}`);
  await page.getByRole("radio", { name: "Cream" }).click();
  let bgCream;
  await waitUntil(async () => (bgCream = await samplePixel(page, previewSel, 0.02, 0.5)).slice(0, 3).join() === "246,239,227", 3000);
  check("Editor: cream background applied", bgCream.slice(0, 3).join() === "246,239,227", `${bgCream}`);

  await page.getByRole("tab", { name: "Text" }).click();
  const input = page.getByRole("textbox", { name: "Caption", exact: true });
  const textAreaBefore = await page.evaluate((sel) => {
    const c = document.querySelector(sel);
    return c.toDataURL().length;
  }, previewSel);
  await input.fill("summer with you");
  await page.waitForTimeout(250);
  const textAreaAfter = await page.evaluate((sel) => document.querySelector(sel).toDataURL().length, previewSel);
  check("Editor: custom text re-renders preview", textAreaBefore !== textAreaAfter);
  await input.fill("x".repeat(60));
  check("Editor: character limit enforced", (await input.inputValue()).length === 32, `${(await input.inputValue()).length}`);
  await page.getByRole("radio", { name: "Handwritten" }).click();
  await page.getByRole("radio", { name: "Align right" }).click();
  await page.getByRole("radio", { name: "Rose" }).click();

  // Text containment: render with and without a worst-case caption; every changed pixel must be inside the text area.
  const containment = await page.evaluate(async () => {
    const { renderComposition, ensureFontsLoaded } = await import("/src/services/canvasService.ts");
    const { TEMPLATES } = await import("/src/data/templates.ts");
    const out = [];
    for (const t of TEMPLATES) {
      for (const content of ["WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW"]) {
        for (const font of ["jakarta", "caveat", "serif", "mono", "comic", "bold", "pixel"]) {
          const base = { filter: "original", background: "template", text: { content: "", font, align: "center", color: "#FF0000" } };
          const withText = { ...base, text: { ...base.text, content } };
          await ensureFontsLoaded(t, withText);
          const date = new Date(2026, 0, 1);
          const a = document.createElement("canvas");
          const b = document.createElement("canvas");
          renderComposition(a, { template: t, photos: [null, null, null, null], settings: base, date }, { scale: 1 });
          renderComposition(b, { template: t, photos: [null, null, null, null], settings: withText, date }, { scale: 1 });
          const da = a.getContext("2d").getImageData(0, 0, a.width, a.height).data;
          const db = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
          const ar = t.text.area;
          let outside = 0;
          let inside = 0;
          for (let i = 0; i < da.length; i += 4) {
            if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) < 24) continue;
            const x = (i / 4) % a.width;
            const y = Math.floor(i / 4 / a.width);
            const inArea = x >= ar.x * t.width - 1 && x <= (ar.x + ar.width) * t.width + 1 && y >= ar.y * t.height - 1 && y <= (ar.y + ar.height) * t.height + 1;
            inArea ? inside++ : outside++;
          }
          out.push({ t: t.id, font, content: content.slice(0, 6), inside, outside });
        }
      }
    }
    return out;
  });
  const leaks = containment.filter((r) => r.outside > 0 || r.inside === 0);
  check("Renderer: caption stays inside text area (all 32 themes × 7 fonts, worst-case caption)", leaks.length === 0, leaks.length ? JSON.stringify(leaks.slice(0, 3)) : `${containment.length} renders`);

  await input.fill("summer with you");
  await page.screenshot({ path: path.join(SHOTS, "04-editor-1440.png"), fullPage: true });

  // Reset
  await page.getByRole("button", { name: "Reset" }).click();
  await page.waitForTimeout(150);
  check("Editor: Reset restores template defaults", (await input.inputValue()) === "dear diary,");
  check("Editor: Reset disabled at defaults", await page.getByRole("button", { name: "Reset" }).isDisabled());

  // Back to camera keeps photos
  await page.getByRole("button", { name: /Camera|Back to Camera/ }).last().click();
  await page.waitForURL("**/booth");
  await page.getByText(/^Live/).waitFor({ timeout: 15000 });
  check("Navigation: Back to Camera keeps photos", (await page.locator("aside img").count()) === 4);
  check("Navigation: camera restarts with one live track", (await liveTracks(page)) === 1);
  await page.getByRole("button", { name: "Continue to Editor" }).click();
  await page.waitForURL("**/editor");

  // Final settings for export checks
  await page.getByRole("radio", { name: "Vintage" }).click();
  await page.getByRole("tab", { name: "Background" }).click();
  await page.getByRole("radio", { name: "Lavender" }).click();
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByRole("textbox", { name: "Caption", exact: true }).fill("best day");
  await page.waitForTimeout(300);

  // --------------------------------------------------------------- Stickers
  await page.getByRole("tab", { name: "Stickers" }).click();
  const panel = page.getByRole("tabpanel", { name: "Stickers" });
  const readStickers = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("angelicastudio:session:v1")).editor.stickers);
  const featuredCount = await panel.getByRole("region", { name: "Featured characters" }).getByRole("button").count();
  check("Stickers: featured characters shown", featuredCount >= 6, `${featuredCount} featured`);
  let artTotal = 0;
  let artBroken = 0;
  for (const name of ["Superheroes", "Anime", "Gaming", "Comic FX", "Cute"]) {
    await panel.getByRole("button", { name: new RegExp(`^${name}`) }).click();
    await page.waitForTimeout(150);
    const r = await panel.evaluate(async (el) => {
      const imgs = [...el.querySelectorAll("section[aria-labelledby=sticker-library] img")];
      imgs.forEach((i) => (i.loading = "eager"));
      await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : new Promise((res) => { i.onload = i.onerror = res; setTimeout(res, 4000); }))));
      return { total: imgs.length, broken: imgs.filter((i) => !i.naturalWidth).length };
    });
    artTotal += r.total;
    artBroken += r.broken;
  }
  check("Stickers: all character artwork loads (5 collections, no broken images)", artTotal >= 40 && artBroken === 0, `${artTotal} images, ${artBroken} broken`);
  const libraryHasIcons = await panel.evaluate((el) => el.querySelectorAll("section[aria-labelledby=sticker-library] li svg").length);
  check("Stickers: library tiles are artwork, not icons", libraryHasIcons === 0, `${libraryHasIcons} svg icons in tiles`);

  await panel.getByRole("button", { name: /^Superheroes/ }).click();
  // A first sticker lands at (0.36, 0.36); grab that region before and after adding it.
  const region = () =>
    page.evaluate((sel) => {
      const c = document.querySelector(sel);
      return Array.from(c.getContext("2d").getImageData(Math.floor(0.36 * c.width) - 15, Math.floor(0.36 * c.height) - 15, 30, 30).data);
    }, previewSel);
  const regionBefore = await region();
  await panel.getByRole("region", { name: "Threadrunner" }).getByRole("button", { name: /Swing/ }).click();
  const boxes = page.locator("[data-sticker]");
  await boxes.first().waitFor();
  check("Stickers: adding a character places it on the photo, selected", (await boxes.count()) === 1 && (await boxes.first().getAttribute("aria-pressed")) === "true");
  check("Stickers: selection toolbar appears", await page.getByRole("toolbar", { name: "Selected sticker" }).isVisible());
  const s0 = (await readStickers())[0];
  let changed = 0;
  await waitUntil(async () => {
    const after = await region();
    changed = 0;
    for (let i = 0; i < after.length; i += 4) if (Math.abs(after[i] - regionBefore[i]) + Math.abs(after[i + 1] - regionBefore[i + 1]) + Math.abs(after[i + 2] - regionBefore[i + 2]) > 40) changed++;
    return changed > 300;
  });
  check("Stickers: character is rendered into the preview canvas", changed > 300 && Math.abs(s0.x - 0.36) < 0.001, `${changed}/900 pixels changed where it landed`);

  // Drag to move
  let bb = await boxes.first().boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 40, bb.y + bb.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  const s1 = (await readStickers())[0];
  check("Stickers: drag moves the character", s1.x > s0.x + 0.03 && s1.y > s0.y + 0.03, `${s0.x.toFixed(3)},${s0.y.toFixed(3)} → ${s1.x.toFixed(3)},${s1.y.toFixed(3)}`);
  // Resize handle
  bb = await page.locator('[data-handle="resize"]').boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 40, bb.y + bb.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  const s2 = (await readStickers())[0];
  check("Stickers: corner handle resizes", s2.size > s1.size * 1.1, `${s1.size.toFixed(3)} → ${s2.size.toFixed(3)}`);
  // Rotate handle
  bb = await page.locator('[data-handle="rotate"]').boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 90, bb.y + bb.height / 2 + 30, { steps: 8 });
  await page.mouse.up();
  const s3 = (await readStickers())[0];
  check("Stickers: rotate handle rotates", Math.abs(s3.rotation - s2.rotation) > 10, `${s2.rotation.toFixed(1)}° → ${s3.rotation.toFixed(1)}°`);
  // Keyboard
  await boxes.first().focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("]");
  const s4 = (await readStickers())[0];
  check("Stickers: keyboard moves and rotates", s4.x < s3.x && Math.abs(s4.rotation - s3.rotation - 5) < 0.01, `x ${s3.x.toFixed(3)}→${s4.x.toFixed(3)}, rot ${s3.rotation.toFixed(1)}→${s4.rotation.toFixed(1)}`);
  // Announcements are written on the next animation frame.
  check("Stickers: actions are announced", await waitUntil(async () => ((await page.locator("section[aria-label=Preview] [role=status]").textContent()) ?? "").length > 0, 3000));
  // Slider + nudge (single-pointer alternatives to dragging)
  await panel.getByRole("slider", { name: "Size" }).fill("60");
  await panel.getByRole("button", { name: "Move up" }).click();
  const s5 = (await readStickers())[0];
  check("Stickers: size slider and nudge buttons work", Math.abs(s5.size - 0.6) < 0.001 && s5.y < s4.y, `size ${s5.size}, y ${s4.y.toFixed(3)}→${s5.y.toFixed(3)}`);
  // Duplicate, layer order, flip, delete
  await page.getByRole("button", { name: "Duplicate" }).first().click();
  let list = await readStickers();
  check("Stickers: duplicate adds a copy on top", list.length === 2 && list[1].assetId === list[0].assetId && list[1].uid !== list[0].uid);
  const topUid = list[1].uid;
  await page.getByRole("toolbar", { name: "Selected sticker" }).getByRole("button", { name: "Send backward" }).click();
  list = await readStickers();
  check("Stickers: send backward changes layer order", list[0].uid === topUid);
  await page.getByRole("toolbar", { name: "Selected sticker" }).getByRole("button", { name: "Flip" }).click();
  list = await readStickers();
  check("Stickers: flip mirrors the character", list.find((s) => s.uid === topUid).flip === true);
  await page.locator(`[data-sticker="${topUid}"]`).focus();
  await page.keyboard.press("Delete");
  list = await readStickers();
  check("Stickers: Delete removes the selected character", list.length === 1 && list[0].uid !== topUid);

  // Upload a character (transparent PNG, 240×120) and a file that isn't an image.
  const uploadPng = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 120;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#FF0000";
    ctx.fillRect(20, 20, 200, 80);
    return c.toDataURL("image/png").split(",")[1];
  });
  await panel.getByRole("button", { name: /^My uploads/ }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  // The message appears after the async upload check settles.
  check("Stickers: non-image upload is rejected with a message", await panel.getByRole("alert").waitFor({ timeout: 3000 }).then(() => true, () => false));
  await page.locator("input[type=file]").setInputFiles({ name: "my-hero.png", mimeType: "image/png", buffer: Buffer.from(uploadPng, "base64") });
  await panel.getByRole("button", { name: "Add my-hero" }).waitFor({ timeout: 5000 });
  list = await readStickers();
  check("Stickers: uploaded character appears in My uploads and on the photo", list.length === 2 && list[1].assetId.startsWith("upload-"));
  const uploadId = list[1].assetId;

  // Shared renderer, isolated: transparency, aspect ratio and layer order are preserved.
  const iso = await page.evaluate(async (assetId) => {
    const { drawStickers, preloadStickers } = await import("/src/services/canvasService.ts");
    const t = { width: 400, height: 400 };
    const st = (over) => ({ uid: "a", assetId, x: 0.5, y: 0.5, size: 0.6, rotation: 0, flip: false, ...over });
    await preloadStickers([st({})]);
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 400;
    const ctx = c.getContext("2d");
    drawStickers(ctx, t, [st({})]);
    const d = ctx.getImageData(0, 0, 400, 400).data;
    let minX = 400, maxX = 0, minY = 400, maxY = 0;
    for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4 + 3] > 128) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const centre = Array.from(ctx.getImageData(200, 200, 1, 1).data);
    const corner = Array.from(ctx.getImageData(200 - 115, 200 - 55, 1, 1).data);
    // Layer order: an opaque built-in sticker on top hides the red one.
    ctx.clearRect(0, 0, 400, 400);
    await preloadStickers([{ assetId: "sfx-pow" }]);
    drawStickers(ctx, t, [st({}), st({ uid: "b", assetId: "sfx-pow", size: 0.9 })]);
    const topPow = Array.from(ctx.getImageData(200, 200, 1, 1).data);
    ctx.clearRect(0, 0, 400, 400);
    drawStickers(ctx, t, [st({ uid: "b", assetId: "sfx-pow", size: 0.9 }), st({})]);
    const topRed = Array.from(ctx.getImageData(200, 200, 1, 1).data);
    return { ratio: (maxX - minX + 1) / (maxY - minY + 1), centre, corner, topPow, topRed };
  }, uploadId);
  check("Renderer: sticker keeps its aspect ratio", Math.abs(iso.ratio - 2.5) < 0.1, `${iso.ratio.toFixed(2)} (expected 2.5)`);
  check("Renderer: sticker transparency preserved", iso.centre[3] === 255 && iso.centre[0] > 240 && iso.corner[3] === 0, `centre ${iso.centre}, transparent corner ${iso.corner}`);
  check("Renderer: layer order respected (top sticker wins)", iso.topRed.slice(0, 3).join() === "255,0,0" && iso.topPow.slice(0, 3).join() !== "255,0,0", `pow-on-top ${iso.topPow} / red-on-top ${iso.topRed}`);

  // Remember what the editor shows in the sticker area to compare with the export.
  const finalStickers = await readStickers();
  const previewStickerArea = await page.evaluate(
    ({ sel, s }) => {
      const c = document.querySelector(sel);
      const small = document.createElement("canvas");
      small.width = 120;
      small.height = 150;
      small.getContext("2d").drawImage(c, 0, 0, 120, 150);
      return Array.from(small.getContext("2d").getImageData(Math.floor(s.x * 120) - 8, Math.floor(s.y * 150) - 8, 16, 16).data);
    },
    { sel: previewSel, s: finalStickers[0] },
  );
  await page.locator("section[aria-label=Preview]").click({ position: { x: 12, y: 220 } });
  check("Stickers: clicking empty stage deselects", (await page.getByRole("toolbar", { name: "Selected sticker" }).count()) === 0);

  const editorPixels = await page.evaluate(async (sel) => {
    const c = document.querySelector(sel);
    return { w: c.width, h: c.height };
  }, previewSel);
  await page.getByRole("button", { name: "Finish" }).click();
  await page.waitForURL("**/result");

  // ----------------------------------------------------------------- Result
  const resultImg = page.locator("section[aria-label='Final photo'] img");
  await resultImg.waitFor({ timeout: 20000 });
  await page.waitForFunction(() => document.querySelector("section[aria-label='Final photo'] img")?.complete);
  const nat = await resultImg.evaluate((i) => ({ w: i.naturalWidth, h: i.naturalHeight }));
  check("Result: final image is 1:3 strip", nat.h === nat.w * 3, `${nat.w}×${nat.h}`);
  check("Result: exported at ≥2× template size", nat.w >= 1200, `${nat.w}px wide (editor preview was ${editorPixels.w}px)`);
  const resBg = await samplePixel(page, "section[aria-label='Final photo'] img", 0.02, 0.5);
  check("Result: background matches editor (lavender)", resBg.slice(0, 3).join() === "228,221,243", `${resBg}`);
  const exportStickerArea = await page.evaluate(
    ({ s }) => {
      const img = document.querySelector("section[aria-label='Final photo'] img");
      const small = document.createElement("canvas");
      small.width = 120;
      small.height = 150;
      small.getContext("2d").drawImage(img, 0, 0, 120, 150);
      return Array.from(small.getContext("2d").getImageData(Math.floor(s.x * 120) - 8, Math.floor(s.y * 150) - 8, 16, 16).data);
    },
    { s: finalStickers[0] },
  );
  let stickerDiff = 0;
  for (let i = 0; i < previewStickerArea.length; i += 4) for (let k = 0; k < 3; k++) stickerDiff += Math.abs(previewStickerArea[i + k] - exportStickerArea[i + k]);
  stickerDiff /= (previewStickerArea.length / 4) * 3;
  check("Export: stickers in the download match the editor preview", stickerDiff < 14, `mean channel difference ${stickerDiff.toFixed(1)}`);
  const uploadedInExport = await samplePixel(page, "section[aria-label='Final photo'] img", finalStickers[1].x, finalStickers[1].y);
  check("Export: uploaded character is in the download", uploadedInExport[0] > 230 && uploadedInExport[1] < 40 && uploadedInExport[2] < 40, `${uploadedInExport}`);
  await page.screenshot({ path: path.join(SHOTS, "05-result-1440.png"), fullPage: true });

  const [pngDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PNG" }).click()]);
  const pngPath = path.join(SHOTS, pngDl.suggestedFilename());
  await pngDl.saveAs(pngPath);
  const pngInfo = imageInfo(fs.readFileSync(pngPath));
  check("Export: PNG filename AngelicaStudio-[timestamp].png", /^AngelicaStudio-\d{8}-\d{6}\.png$/.test(pngDl.suggestedFilename()), pngDl.suggestedFilename());
  check("Export: PNG is a valid PNG with matching size", pngInfo?.type === "png" && pngInfo.width === nat.w && pngInfo.height === nat.h, JSON.stringify(pngInfo));
  await page.getByRole("button", { name: "Downloaded PNG" }).waitFor();
  check("Result: success feedback shown", await page.getByText("Download started:").isVisible());

  const [jpgDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JPG" }).click()]);
  const jpgPath = path.join(SHOTS, jpgDl.suggestedFilename());
  await jpgDl.saveAs(jpgPath);
  const jpgInfo = imageInfo(fs.readFileSync(jpgPath));
  check("Export: JPG filename AngelicaStudio-[timestamp].jpg", /^AngelicaStudio-\d{8}-\d{6}\.jpg$/.test(jpgDl.suggestedFilename()), jpgDl.suggestedFilename());
  check("Export: JPG is a valid JPEG with matching size", jpgInfo?.type === "jpeg" && jpgInfo.width === nat.w && jpgInfo.height === nat.h, JSON.stringify(jpgInfo));

  // Transparent background: PNG has alpha, JPG is white.
  await page.goBack();
  await page.waitForURL("**/editor");
  await page.getByRole("tab", { name: "Background" }).click();
  await page.getByRole("radio", { name: "Transparent (PNG only)" }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.waitForURL("**/result");
  await resultImg.waitFor();
  await page.waitForFunction(() => document.querySelector("section[aria-label='Final photo'] img")?.complete);
  const alphaPx = await samplePixel(page, "section[aria-label='Final photo'] img", 0.01, 0.5);
  check("Export: transparent PNG has alpha=0 background", alphaPx[3] === 0, `${alphaPx}`);
  const [jpgT] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JPG" }).click()]);
  const jpgTPath = path.join(SHOTS, "transparent-" + jpgT.suggestedFilename());
  await jpgT.saveAs(jpgTPath);
  const jpgWhite = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/jpeg;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return Array.from(ctx.getImageData(Math.floor(img.width * 0.01), Math.floor(img.height * 0.5), 1, 1).data);
  }, fs.readFileSync(jpgTPath).toString("base64"));
  check("Export: JPG of transparent design uses white background", jpgWhite.slice(0, 3).every((v) => v >= 250), `${jpgWhite}`);

  // Each template exports with the right canvas dimensions.
  const templateDims = await page.evaluate(async () => {
    const { exportComposition } = await import("/src/services/canvasService.ts");
    const { TEMPLATES } = await import("/src/data/templates.ts");
    const photo = document.createElement("canvas");
    photo.width = 1280;
    photo.height = 720;
    photo.getContext("2d").fillRect(0, 0, 1280, 720);
    const out = [];
    for (const t of TEMPLATES) {
      const r = await exportComposition(
        { template: t, photos: [photo, photo, photo, photo], settings: { filter: "original", background: "template", text: { content: "hi", font: "jakarta", align: "center", color: "auto" } } },
        "png",
      );
      out.push({ id: t.id, w: r.width, h: r.height, ratio: t.width / t.height });
    }
    return out;
  });
  check(
    "Renderer: all templates export at correct ratio and ≥2×",
    templateDims.every((d) => Math.abs(d.w / d.h - d.ratio) < 0.002 && d.w >= 1200),
    templateDims.map((d) => `${d.id} ${d.w}×${d.h}`).join(", "),
  );

  // Retake Photos from result goes to booth with photos kept.
  await page.getByRole("button", { name: "Retake Photos" }).click();
  await page.waitForURL("**/booth");
  await page.locator("aside img").first().waitFor({ timeout: 5000 }).catch(() => {});
  check("Result: Retake Photos → booth with photos for review", (await page.locator("aside img").count()) === 4);
  await page.goto(BASE + "/editor");

  // ------------------------------------------------------- Session recovery
  await page.getByText("Your photos were cleared").waitFor({ timeout: 8000 }).catch(() => {});
  check("Recovery: reload on /editor explains photos were cleared", await page.getByText("Your photos were cleared").isVisible());
  await page.goto(BASE + "/result");
  await page.getByText("Your photos were cleared").waitFor({ timeout: 5000 }).catch(() => {});
  check("Recovery: /result without photos shows recovery", await page.getByText("Your photos were cleared").isVisible());
  await page.getByRole("link", { name: "Go to camera" }).click();
  await page.waitForURL("**/booth");
  await page.getByText("The page was refreshed").waitFor({ timeout: 5000 }).catch(() => {});
  check("Recovery: booth explains refresh", await page.getByText("The page was refreshed").isVisible());

  // New session from result
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + "/booth");
  await p2.getByText("Let's pick a style first").waitFor({ timeout: 5000 }).catch(() => {});
  check("Recovery: /booth with no template asks to pick one", await p2.getByText("Let's pick a style first").isVisible());
  await p2.goto(BASE + "/editor");
  check("Recovery: /editor with no template asks to pick one", await p2.getByText("Let's pick a style first").isVisible());
  await p2.goto(BASE + "/nope");
  check("Routing: unknown route shows 404 page", await p2.getByText("This page wandered off").isVisible());
  await ctx2.close();

  // ------------------------------------------------------------ Responsive
  const widths = [1440, 1024, 768, 390];
  const ctxR = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctxR.addInitScript(INSTRUMENT);
  const pr = await ctxR.newPage();
  pr.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));
  await pr.goto(BASE + "/templates");
  await pr.getByRole("radio", { name: /Classic Polaroid/ }).click();
  await pr.getByRole("button", { name: "Continue" }).click();
  await pr.getByText(/^Live/).waitFor({ timeout: 15000 });
  await pr.getByRole("radio", { name: "3 seconds" }).click();
  await pr.getByRole("button", { name: "Start Capture" }).click();
  await pr.getByText("Looking good!").waitFor({ timeout: 30000 });
  for (const w of widths) {
    await pr.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
    for (const [route, name] of [["/", "landing"], ["/templates", "templates"], ["/booth", "booth"], ["/editor", "editor"], ["/result", "result"]]) {
      // Internal navigation keeps the in-memory session.
      await pr.evaluate((r) => {
        window.history.pushState({}, "", r);
        window.dispatchEvent(new PopStateEvent("popstate"));
      }, route);
      await pr.waitForTimeout(route === "/result" ? 1500 : route === "/booth" ? 1200 : 900);
      const ok = await noHorizontalOverflow(pr);
      check(`Responsive ${w}px ${name}: no horizontal overflow`, ok);
      await pr.screenshot({ path: path.join(SHOTS, `r-${w}-${name}.png`), fullPage: true });
    }
  }
  await pr.setViewportSize({ width: 390, height: 844 });
  await pr.evaluate(() => {
    window.history.pushState({}, "", "/booth");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await pr.getByText(/^Live/).waitFor({ timeout: 15000 });
  const mobileCam = await pr.locator("video").boundingBox();
  check("Responsive 390px: camera preview fits screen width", mobileCam && mobileCam.width <= 390 && mobileCam.width > 300, JSON.stringify(mobileCam));
  // Reduced motion turns off the scroll-driven effects; the layout must still hold.
  await pr.emulateMedia({ reducedMotion: "reduce" });
  for (const w of [1440, 390]) {
    await pr.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
    await pr.evaluate(() => {
      window.history.pushState({}, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await pr.waitForTimeout(900);
    check(`Responsive ${w}px landing (reduced motion): no horizontal overflow`, await noHorizontalOverflow(pr));
  }
  await pr.emulateMedia({ reducedMotion: null });
  await ctxR.close();

  await context.close();
  await browser.close();

  // -------------------------------------------------- Camera error states
  await errorScenarios();

  const relevantErrors = consoleErrors.filter((e) => !/favicon|DevTools/.test(e));
  check("No console errors / uncaught exceptions during the run", relevantErrors.length === 0, relevantErrors.slice(0, 5).join(" | "));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots: ${SHOTS}`);
  process.exit(failed.length ? 1 : 0);
}

async function errorScenarios() {
  // Permission denied: real permission prompt auto-dismissed as "Block" in headless without fake-ui.
  const denyBrowser = await chromium.launch({ channel: CHANNEL, headless: true, args: ["--use-fake-device-for-media-stream", "--deny-permission-prompts", ...GL_ARGS] });
  const ctx = await denyBrowser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => sessionStorage.setItem("angelicastudio:session:v1", JSON.stringify({ templateId: "web-hero" })));
  const page = await ctx.newPage();
  await page.goto(BASE + "/booth");
  await page.getByText("Camera access is blocked").waitFor({ timeout: 10000 }).catch(() => {});
  check("Camera error: permission denied message", await page.getByText("Camera access is blocked").isVisible());
  check("Camera error: Start Capture disabled when camera blocked", await page.getByRole("button", { name: "Start Capture" }).isDisabled());
  check("Camera error: Try again offered", await page.getByRole("button", { name: "Try again" }).isVisible());
  await page.screenshot({ path: path.join(SHOTS, "06-booth-permission-denied.png") });
  await ctx.close();
  await denyBrowser.close();

  // Simulated device errors.
  const browser = await chromium.launch({ channel: CHANNEL, headless: true, args: FAKE_CAMERA_ARGS });
  for (const [name, expected] of [
    ["NotFoundError", "No camera found"],
    ["NotReadableError", "Your camera is busy"],
  ]) {
    const c = await browser.newContext();
    await c.addInitScript((errName) => {
      sessionStorage.setItem("angelicastudio:session:v1", JSON.stringify({ templateId: "pink-diary" }));
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("simulated", errName));
    }, name);
    const p = await c.newPage();
    await p.goto(BASE + "/booth");
    await p.getByText(expected).waitFor({ timeout: 8000 }).catch(() => {});
    check(`Camera error: ${name} → "${expected}"`, await p.getByText(expected).isVisible());
    if (name === "NotFoundError") {
      // Recovery: retry once the "device" is back.
      await p.evaluate(() => {
        delete navigator.mediaDevices.getUserMedia;
      });
      await p.getByRole("button", { name: "Try again" }).click();
      await p.getByText(/^Live/).waitFor({ timeout: 10000 }).catch(() => {});
      check("Camera error: Try again recovers once camera is available", await p.getByText(/^Live/).isVisible());
    }
    await c.close();
  }
  const c = await browser.newContext();
  await c.addInitScript(() => {
    sessionStorage.setItem("angelicastudio:session:v1", JSON.stringify({ templateId: "pink-diary" }));
    Object.defineProperty(navigator, "mediaDevices", { value: undefined });
  });
  const p = await c.newPage();
  await p.goto(BASE + "/booth");
  check("Camera error: unsupported browser message", await p.getByText("This browser can't use a webcam").isVisible());
  await c.close();

  // Camera unplugged mid-session.
  const c2 = await browser.newContext();
  await c2.addInitScript(() => sessionStorage.setItem("angelicastudio:session:v1", JSON.stringify({ templateId: "pink-diary" })));
  await c2.addInitScript(INSTRUMENT);
  const p2 = await c2.newPage();
  await p2.goto(BASE + "/booth");
  await p2.getByText(/^Live/).waitFor({ timeout: 15000 });
  await p2.getByRole("button", { name: "Start Capture" }).click();
  await p2.locator(".animate-count").first().waitFor();
  await p2.evaluate(() => window.__streams.forEach((s) => s.getTracks().forEach((t) => t.dispatchEvent(new Event("ended")))));
  await p2.getByText("The camera disconnected").waitFor({ timeout: 5000 }).catch(() => {});
  check("Camera error: disconnect mid-capture shows message", await p2.getByText("The camera disconnected").isVisible());
  await p2.waitForTimeout(3500);
  check("Camera error: disconnect cancels capture (no black frames)", (await p2.locator("aside img").count()) === 0);
  await c2.close();
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
