/**
 * End-to-end QA for "Your own template" (custom uploaded designs).
 *
 *   npm run dev                  # http://localhost:5173
 *   npm run test:e2e:custom      # in another terminal
 *
 * Generates design files in the browser (a transparent PNG frame with three
 * holes, an opaque JPG), then drives upload → slot editor → preview → camera
 * (fake webcam) → editor → export, and checks the downloaded pixels.
 *
 * Env: BASE_URL, BROWSER_CHANNEL (chrome|msedge), SHOTS_DIR, HEADED=1.
 */
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:5173";
const CHANNEL = process.env.BROWSER_CHANNEL ?? "chrome";
const SHOTS = path.resolve(process.env.SHOTS_DIR ?? "test-results");
fs.mkdirSync(SHOTS, { recursive: true });

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}
async function waitUntil(fn, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 60));
  }
  return false;
}

const GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const FAKE_CAMERA_ARGS = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", ...GL_ARGS];

/** Tracks blob URLs made from uploaded Files, and which were revoked. */
const INSTRUMENT = () => {
  window.__fileUrls = [];
  window.__revoked = [];
  window.__captures = 0;
  const create = URL.createObjectURL;
  URL.createObjectURL = (obj) => {
    const url = create(obj);
    if (obj instanceof File) window.__fileUrls.push(url);
    if (obj instanceof Blob && obj.type === "image/jpeg" && !(obj instanceof File)) window.__captures++;
    return url;
  };
  const revoke = URL.revokeObjectURL;
  URL.revokeObjectURL = (url) => {
    window.__revoked.push(url);
    return revoke(url);
  };
};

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

/** Pixel of an <img>/<canvas> (by selector) at fractional coords, full resolution. */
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

/** Pixels of a downloaded file, decoded in the page. */
async function filePixels(page, file, mime, points) {
  const b64 = fs.readFileSync(file).toString("base64");
  return page.evaluate(
    async ({ b64, mime, points }) => {
      const img = new Image();
      img.src = `data:${mime};base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return points.map(([fx, fy]) => Array.from(ctx.getImageData(Math.floor(fx * img.width), Math.floor(fy * img.height), 1, 1).data));
    },
    { b64, mime, points },
  );
}

// Frame fixture: 1080 × 1620, blue, a white caption band, three transparent holes and
// a thin transparent border (which must NOT be detected as a photo hole).
const FRAME = { W: 1080, H: 1620, color: [43, 108, 176], holes: [[90, 90, 900, 440], [90, 580, 900, 440], [90, 1070, 900, 380]] };

async function makeFixtures(page) {
  return page.evaluate(async (FRAME) => {
    const toB64 = (blob) =>
      new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1]);
        r.readAsDataURL(blob);
      });
    const blobOf = (canvas, type, q) => new Promise((resolve) => canvas.toBlob(resolve, type, q));

    const frame = document.createElement("canvas");
    frame.width = FRAME.W;
    frame.height = FRAME.H;
    let ctx = frame.getContext("2d");
    ctx.fillStyle = `rgb(${FRAME.color.join(",")})`;
    ctx.fillRect(0, 0, FRAME.W, FRAME.H);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(140, 1500, 800, 70);
    for (const [x, y, w, h] of FRAME.holes) {
      ctx.clearRect(x, y, w, h);
    }
    // 6px transparent border
    ctx.clearRect(0, 0, FRAME.W, 6);
    ctx.clearRect(0, FRAME.H - 6, FRAME.W, 6);
    ctx.clearRect(0, 0, 6, FRAME.H);
    ctx.clearRect(FRAME.W - 6, 0, 6, FRAME.H);

    const bg = document.createElement("canvas");
    bg.width = 1200;
    bg.height = 800;
    ctx = bg.getContext("2d");
    ctx.fillStyle = "#F2C14E";
    ctx.fillRect(0, 0, 1200, 800);
    ctx.fillStyle = "#9A9A9A";
    ctx.fillRect(80, 120, 480, 520);
    ctx.fillRect(640, 120, 480, 520);

    const tiny = document.createElement("canvas");
    tiny.width = 120;
    tiny.height = 120;
    tiny.getContext("2d").fillRect(0, 0, 120, 120);

    return {
      frame: await toB64(await blobOf(frame, "image/png")),
      frame2: await toB64(await blobOf(frame, "image/webp", 1)),
      bg: await toB64(await blobOf(bg, "image/jpeg", 0.95)),
      tiny: await toB64(await blobOf(tiny, "image/png")),
    };
  }, FRAME);
}

const file = (name, mimeType, b64) => ({ name, mimeType, buffer: Buffer.from(b64, "base64") });

async function slotRects(page) {
  return page.locator("[data-slot]").evaluateAll((els) =>
    els.map((el) => ({ id: el.dataset.slot, x: parseFloat(el.style.left) / 100, y: parseFloat(el.style.top) / 100, w: parseFloat(el.style.width) / 100, h: parseFloat(el.style.height) / 100 })),
  );
}

async function drag(page, locator, dx, dy, { hold } = {}) {
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y + (dy * i) / 8);
  if (hold) await hold();
  await page.mouse.up();
}

/** In-app navigation (no reload: photos and designs live in memory). */
async function go(page, to) {
  await page.evaluate((p) => {
    window.history.pushState({}, "", p);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, to);
  await page.waitForURL("**" + to);
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function capture(page, count) {
  await page.getByRole("button", { name: "Start Capture" }).waitFor({ timeout: 15000 });
  await waitUntil(async () => await page.getByRole("button", { name: "Start Capture" }).isEnabled(), 15000);
  await page.evaluate(() => (window.__captures = 0));
  await page.getByRole("button", { name: "Start Capture" }).click();
  await page.getByText("Looking good!").waitFor({ timeout: 40000 });
  return page.evaluate(() => window.__captures);
}

async function main() {
  const browser = await chromium.launch({ channel: CHANNEL, headless: !process.env.HEADED, args: FAKE_CAMERA_ARGS });
  const consoleErrors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await context.addInitScript(INSTRUMENT);
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
  page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));

  // ------------------------------------------------------------ Entry point
  await page.goto(BASE + "/templates");
  const card = page.locator("[data-custom-card]");
  await card.waitFor();
  check("Templates: 'Your own template' card shown", (await card.getAttribute("data-custom-card")) === "empty");
  check("Templates: card CTA reads 'Upload Your Design'", await page.getByRole("link", { name: "Upload Your Design" }).isVisible());
  const cardStyle = await card.evaluate((el) => getComputedStyle(el).borderStyle);
  check("Templates: custom card is visually distinct (dashed border)", cardStyle === "dashed", cardStyle);
  await page.screenshot({ path: path.join(SHOTS, "custom-01-templates-card.png") });
  await page.getByRole("link", { name: "Upload Your Design" }).click();
  await page.waitForURL("**/custom");
  check("Custom: upload stage", await page.getByRole("heading", { level: 1, name: /Upload your design/ }).waitFor().then(() => true, () => false));
  check("Custom: later stages locked before upload", await page.getByRole("button", { name: /Step 2/ }).isDisabled());

  const fx = await makeFixtures(page);
  const input = page.locator("input[type=file]").first();

  // ------------------------------------------------------------- Validation
  await input.setInputFiles(file("animation.gif", "image/gif", Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;").toString("base64")));
  await page.getByRole("alert").waitFor();
  check("Validation: GIF rejected", (await page.getByRole("alert").textContent()).includes("is a GIF"), await page.getByRole("alert").textContent());
  await input.setInputFiles(file("fake.png", "image/png", Buffer.from("this is not an image at all").toString("base64")));
  await waitUntil(async () => (await page.getByRole("alert").textContent()).includes("fake.png"));
  check("Validation: renamed non-image rejected", (await page.getByRole("alert").textContent()).includes("isn't a valid PNG"), await page.getByRole("alert").textContent());
  const big = Buffer.alloc(11 * 1024 * 1024);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(big);
  await input.setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: big });
  await waitUntil(async () => (await page.getByRole("alert").textContent()).includes("huge.png"));
  check("Validation: file over 10 MB rejected", (await page.getByRole("alert").textContent()).includes("limit is 10 MB"), await page.getByRole("alert").textContent());
  await input.setInputFiles(file("tiny.png", "image/png", fx.tiny));
  await waitUntil(async () => (await page.getByRole("alert").textContent()).includes("120 × 120"));
  check("Validation: too-small design rejected", (await page.getByRole("alert").textContent()).includes("at least 300 px"), await page.getByRole("alert").textContent());
  await input.setInputFiles(file("notes.txt", "text/plain", Buffer.from("hello").toString("base64")));
  await waitUntil(async () => (await page.getByRole("alert").textContent()).includes("notes.txt"));
  check("Validation: text file rejected", (await page.getByRole("alert").textContent()).includes("PNG, JPG or WebP"), await page.getByRole("alert").textContent());

  // ---------------------------------------------------------------- Upload
  await input.setInputFiles(file("summer-party_frame.png", "image/png", fx.frame));
  await page.locator("[data-design-info]").waitFor({ timeout: 10000 });
  const info = await page.locator("[data-design-info]").textContent();
  check("Upload: preview shows format and dimensions", info.includes("PNG") && info.includes("1080 × 1620 px"), info);
  check("Upload: design preview image shown", await page.getByRole("img", { name: /Your uploaded design/ }).isVisible());
  check("Upload: transparency detected", await page.getByText("Transparent areas found").isVisible());
  check("Upload: three photo holes detected (border ignored)", await page.getByText("3 photo areas detected").isVisible());
  check("Upload: success feedback", (await page.getByRole("status").filter({ hasText: "Design uploaded" }).count()) > 0);
  await page.screenshot({ path: path.join(SHOTS, "custom-02-uploaded.png") });

  // Replace with the WebP version: the old blob URL must be revoked.
  const firstUrl = await page.evaluate(() => window.__fileUrls.at(-1));
  await page.locator("input[type=file]").first().setInputFiles(file("summer-party_frame.webp", "image/webp", fx.frame2));
  await waitUntil(async () => (await page.locator("[data-design-info]").textContent()).includes("WebP"));
  check("Upload: replace swaps the design", (await page.locator("[data-design-info]").textContent()).includes("WebP"));
  check("Upload: replaced design's blob URL revoked", await waitUntil(() => page.evaluate((u) => window.__revoked.includes(u), firstUrl)));
  // Back to the PNG for the rest of the run.
  const secondUrl = await page.evaluate(() => window.__fileUrls.at(-1));
  await page.locator("input[type=file]").first().setInputFiles(file("summer-party_frame.png", "image/png", fx.frame));
  await waitUntil(async () => (await page.locator("[data-design-info]").textContent()).includes("PNG"));
  check("Upload: second replacement also revoked", await waitUntil(() => page.evaluate((u) => window.__revoked.includes(u), secondUrl)));

  // ------------------------------------------------------------- Slot editor
  await page.getByRole("button", { name: "Place photos" }).click();
  await page.waitForURL("**/custom?step=slots");
  await page.locator("[data-slot]").first().waitFor();
  let rects = await slotRects(page);
  check("Slots: one slot per detected hole", rects.length === 3, `${rects.length}`);
  const holesOk = FRAME.holes.every(([x, y, w, h], i) => {
    const r = rects[i];
    return r && Math.abs(r.x - x / FRAME.W) < 0.015 && Math.abs(r.y - y / FRAME.H) < 0.015 && Math.abs(r.w - w / FRAME.W) < 0.02 && Math.abs(r.h - h / FRAME.H) < 0.02;
  });
  check("Slots: auto-detected slots match the holes, in reading order", holesOk, JSON.stringify(rects.map((r) => [r.x, r.y, r.w, r.h].map((v) => v.toFixed(3)))));
  check("Mode: transparent frame selected and recommended", (await page.locator("[data-mode=frame]").getAttribute("aria-checked")) === "true" && (await page.locator("[data-mode=frame]").textContent()).includes("Recommended"));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, "custom-03-slots-1440.png") });

  // Drag slot 1.
  const slot1 = page.locator("[data-slot]").nth(0);
  await drag(page, slot1, 40, 30);
  let after = (await slotRects(page))[0];
  check("Slots: drag moves a slot", after.x > rects[0].x + 0.01 && after.y > rects[0].y + 0.005, `${rects[0].x.toFixed(3)}→${after.x.toFixed(3)}`);
  // Escape cancels a drag in progress.
  const beforeCancel = after;
  await drag(page, slot1, -60, 0, { hold: () => page.keyboard.press("Escape") });
  after = (await slotRects(page))[0];
  check("Slots: Escape cancels a drag", Math.abs(after.x - beforeCancel.x) < 0.001, `${beforeCancel.x.toFixed(3)} vs ${after.x.toFixed(3)}`);
  // Resize from the bottom-right handle.
  const se = slot1.locator("[data-handle=se]");
  await drag(page, se, -50, -40);
  const resized = (await slotRects(page))[0];
  check("Slots: corner handle resizes", resized.w < after.w - 0.02 && resized.h < after.h - 0.01 && Math.abs(resized.x - after.x) < 0.001, `${after.w.toFixed(3)}→${resized.w.toFixed(3)}`);
  // Keyboard: arrows move, Alt+arrows resize.
  await page.locator("[data-slot]").nth(1).focus();
  const k0 = (await slotRects(page))[1];
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Alt+ArrowDown");
  const k1 = (await slotRects(page))[1];
  check("Slots: keyboard moves and resizes", k1.x > k0.x && k1.h > k0.h, `x ${k0.x.toFixed(3)}→${k1.x.toFixed(3)}, h ${k0.h.toFixed(3)}→${k1.h.toFixed(3)}`);
  check("Slots: focused slot is selected", (await page.locator("[data-slot]").nth(1).getAttribute("aria-pressed")) === "true");
  // Precise fields.
  const wField = page.getByLabel("W", { exact: true });
  await wField.fill("700");
  await wField.press("Enter");
  const k2 = (await slotRects(page))[1];
  check("Slots: numeric width field", Math.abs(k2.w * FRAME.W - 700) < 1.5, `${(k2.w * FRAME.W).toFixed(1)}px`);

  // Count: 4 adds a slot, 1 removes, then back to the holes.
  await page.getByRole("radio", { name: "4 photos" }).click();
  check("Count: 4 photos adds a slot", (await page.locator("[data-slot]").count()) === 4);
  check("Count: add disabled at the maximum", await page.getByRole("button", { name: "Add photo slot" }).isDisabled());
  await page.getByRole("radio", { name: "1 photo" }).click();
  check("Count: 1 photo keeps one slot", (await page.locator("[data-slot]").count()) === 1);
  check("Count: last slot can't be deleted", await page.getByRole("button", { name: "Delete photo slot 1" }).isDisabled());
  await page.getByRole("button", { name: "Add photo slot" }).click();
  check("Slots: add photo slot", (await page.locator("[data-slot]").count()) === 2);
  await page.getByRole("button", { name: "Delete photo slot 2" }).click();
  check("Slots: delete photo slot", (await page.locator("[data-slot]").count()) === 1);
  await page.getByRole("button", { name: "Fit to transparent areas" }).click();
  rects = await slotRects(page);
  check("Slots: 'Fit to transparent areas' restores the three hole slots", rects.length === 3);

  // Order.
  const ids0 = rects.map((r) => r.id);
  await page.getByRole("button", { name: "Move photo 1 later" }).click();
  const ids1 = (await slotRects(page)).map((r) => r.id);
  check("Order: move photo 1 later swaps slots 1 and 2", ids1[0] === ids0[1] && ids1[1] === ids0[0], ids1.join());
  await page.getByRole("button", { name: "Move photo 2 earlier" }).click();
  check("Order: and back", (await slotRects(page)).map((r) => r.id).join() === ids0.join());

  // Composition area + auto-arrange.
  await page.getByRole("button", { name: "Set photo area" }).click();
  check("Area: photo area box editable", await page.getByRole("button", { name: "Photo area", exact: true }).isVisible());
  check("Area: slots inert while editing the area", (await page.locator("[data-slot]").first().evaluate((el) => getComputedStyle(el).pointerEvents)) === "none");
  await page.getByRole("button", { name: "Done with area" }).click();
  await page.getByRole("radio", { name: "Column" }).click();
  await page.getByRole("button", { name: "Arrange 3 photos" }).click();
  const arranged = await slotRects(page);
  const evenGaps = Math.abs(arranged[1].y - (arranged[0].y + arranged[0].h) - (arranged[2].y - (arranged[1].y + arranged[1].h))) < 0.002;
  check("Area: auto-arrange lays slots out evenly in a column", evenGaps && arranged.every((r) => Math.abs(r.x - arranged[0].x) < 0.001), JSON.stringify(arranged.map((r) => r.y.toFixed(3))));
  await page.getByRole("button", { name: "Fit to transparent areas" }).click();

  // Mode switch shows in the render (background mode puts the design under the photos).
  const samplesBtn = page.getByRole("button", { name: "Sample photos", exact: true });
  if ((await samplesBtn.getAttribute("aria-pressed")) !== "true") await samplesBtn.click();
  await page.waitForTimeout(300);
  const canvasSel = "section[aria-label='Template preview'] canvas";
  const holeCenter = [0.5, (FRAME.holes[0][1] + FRAME.holes[0][3] / 2) / FRAME.H];
  const framePx = await samplePixel(page, canvasSel, ...holeCenter);
  const signature = () =>
    page.evaluate((sel) => {
      const c = document.querySelector(sel);
      const s = document.createElement("canvas");
      s.width = 40;
      s.height = 60;
      s.getContext("2d").drawImage(c, 0, 0, 40, 60);
      return Array.from(s.getContext("2d").getImageData(0, 0, 40, 60).data);
    }, canvasSel);
  // Grow slot 1 over the frame: in frame mode the frame covers it, in background mode the photo does.
  await page.locator("[data-slot]").first().click();
  const hField = page.getByLabel("H", { exact: true });
  await hField.fill("900");
  await hField.press("Enter");
  await page.waitForTimeout(250);
  const sigFrame = await signature();
  await page.locator("[data-mode=background]").click();
  await page.waitForTimeout(250);
  const sigBackground = await signature();
  let modeDiff = 0;
  for (let i = 0; i < sigFrame.length; i++) modeDiff += Math.abs(sigFrame[i] - sigBackground[i]);
  await page.locator("[data-mode=frame]").click();
  check("Mode: frame shows sample photo through the hole", framePx && !(Math.abs(framePx[0] - 43) < 12 && Math.abs(framePx[2] - 176) < 12), `${framePx}`);
  check("Mode: switching mode changes the layer order in the canvas", modeDiff / sigFrame.length > 2, `mean diff ${(modeDiff / sigFrame.length).toFixed(1)}`);
  check("Mode: selected mode is explicit", (await page.locator("[data-mode=frame]").getAttribute("aria-checked")) === "true");
  await page.getByRole("button", { name: "Fit to transparent areas" }).click();

  // ----------------------------------------------------------------- Preview
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.waitForURL("**/custom?step=preview");
  await page.locator("[data-checks]").waitFor();
  check("Preview: checks pass for the hole-fitted slots", (await page.locator("[data-checks]").getAttribute("data-checks")) === "ok", await page.locator("[data-checks]").textContent());
  check("Preview: sample photos used before capture", await page.getByText("Sample photos").first().isVisible());
  const previewSel = "section[aria-label='Template preview'] canvas";
  const previewOk = await waitUntil(async () => {
    const top = await samplePixel(page, previewSel, 0.5, 40 / FRAME.H);
    const hole = await samplePixel(page, previewSel, 0.5, (FRAME.holes[0][1] + FRAME.holes[0][3] / 2) / FRAME.H);
    return top && hole && top.slice(0, 3).every((v, i) => Math.abs(v - FRAME.color[i]) < 6) && hole[3] === 255 && hole.slice(0, 3).reduce((d, v, i) => d + Math.abs(v - FRAME.color[i]), 0) > 60;
  }, 4000);
  check("Preview: renders the design over sample photos", previewOk);
  await page.screenshot({ path: path.join(SHOTS, "custom-04-preview.png") });

  // ---------------------------------------------------------------- Use it
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Template name").fill("Summer Party");
  await page.locator("[data-use-template]").click();
  await page.waitForURL("**/booth");
  check("Use: navigates to the existing Camera Studio", await page.getByText("Summer Party · 3 photos").waitFor().then(() => true, () => false));

  // ------------------------------------------------------------------ Camera
  const shots = await capture(page, 3);
  check("Camera: exactly three photos captured", shots === 3, `${shots}`);
  check("Camera: three thumbnails", (await page.locator("aside img").count()) === 3);
  check("Camera: progress shows 3/3", (await page.getByText("/3").count()) > 0);
  await page.screenshot({ path: path.join(SHOTS, "custom-05-booth.png") });
  await page.getByRole("button", { name: "Continue to Editor" }).click();
  await page.waitForURL("**/editor");
  const editorCanvas = "section[aria-label=Preview] canvas";
  await page.locator(editorCanvas).waitFor();
  await page.waitForTimeout(600);
  await page.getByRole("tab", { name: "Background" }).click();
  check("Editor: 'As designed' background for uploaded designs", await page.getByRole("radio", { name: "As designed (keeps transparency)" }).isVisible());
  check("Editor: canvas has the design's aspect ratio", await page.locator(editorCanvas).evaluate((c) => Math.abs(c.width / c.height - 1080 / 1620) < 0.01));
  await page.screenshot({ path: path.join(SHOTS, "custom-06-editor.png") });
  const editorSmall = await page.evaluate((sel) => {
    const c = document.querySelector(sel);
    const s = document.createElement("canvas");
    s.width = 60;
    s.height = 90;
    s.getContext("2d").drawImage(c, 0, 0, 60, 90);
    return Array.from(s.getContext("2d").getImageData(0, 0, 60, 90).data);
  }, editorCanvas);
  await page.getByRole("button", { name: "Finish" }).click();
  await page.waitForURL("**/result");

  // ------------------------------------------------------------------ Result
  const resultSel = "section[aria-label='Final photo'] img";
  await page.locator(resultSel).waitFor({ timeout: 20000 });
  await page.waitForFunction((sel) => document.querySelector(sel)?.complete, resultSel);
  const nat = await page.locator(resultSel).evaluate((i) => ({ w: i.naturalWidth, h: i.naturalHeight }));
  check("Result: exported at the design's own size", nat.w === 1080 && nat.h === 1620, `${nat.w}×${nat.h}`);
  const resultSmall = await page.evaluate((sel) => {
    const img = document.querySelector(sel);
    const s = document.createElement("canvas");
    s.width = 60;
    s.height = 90;
    s.getContext("2d").drawImage(img, 0, 0, 60, 90);
    return Array.from(s.getContext("2d").getImageData(0, 0, 60, 90).data);
  }, resultSel);
  let diff = 0;
  let n = 0;
  for (let i = 0; i < editorSmall.length; i += 4) {
    if (editorSmall[i + 3] < 250 || resultSmall[i + 3] < 250) continue; // skip transparent border
    for (let k = 0; k < 3; k++) diff += Math.abs(editorSmall[i + k] - resultSmall[i + k]);
    n += 3;
  }
  // The fake camera animates, so photo areas differ slightly between renders; the frame dominates.
  check("Result: export matches the editor preview", diff / n < 18, `mean channel difference ${(diff / n).toFixed(1)}`);
  const [pngDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PNG" }).click()]);
  const pngPath = path.join(SHOTS, "custom-" + pngDl.suggestedFilename());
  await pngDl.saveAs(pngPath);
  const pngInfo = imageInfo(fs.readFileSync(pngPath));
  check("Export: PNG valid at 1080×1620", pngInfo?.type === "png" && pngInfo.width === 1080 && pngInfo.height === 1620, JSON.stringify(pngInfo));
  const [framePixel, holePixel, borderPixel, bandPixel] = await filePixels(page, pngPath, "image/png", [
    [0.5, 40 / 1620],
    [0.5, (FRAME.holes[1][1] + FRAME.holes[1][3] / 2) / FRAME.H],
    [2 / 1080, 0.5],
    [0.5, 1535 / 1620],
  ]);
  check("Export: frame layer drawn on top (frame colour)", framePixel.slice(0, 3).every((v, i) => Math.abs(v - FRAME.color[i]) < 4) && framePixel[3] === 255, `${framePixel}`);
  check("Export: captured photo visible through the hole", holePixel[3] === 255 && !(Math.abs(holePixel[0] - 43) < 10 && Math.abs(holePixel[2] - 176) < 10), `${holePixel}`);
  check("Export: PNG keeps the design's transparent areas", borderPixel[3] === 0, `${borderPixel}`);
  check("Export: overlay decorations preserved", bandPixel.slice(0, 3).every((v) => v > 245), `${bandPixel}`);
  const [jpgDl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JPG" }).click()]);
  const jpgPath = path.join(SHOTS, "custom-" + jpgDl.suggestedFilename());
  await jpgDl.saveAs(jpgPath);
  const jpgInfo = imageInfo(fs.readFileSync(jpgPath));
  check("Export: JPG valid at 1080×1620", jpgInfo?.type === "jpeg" && jpgInfo.width === 1080 && jpgInfo.height === 1620, JSON.stringify(jpgInfo));
  const [jpgBorder] = await filePixels(page, jpgPath, "image/jpeg", [[2 / 1080, 0.5]]);
  check("Export: JPG fills transparency with white", jpgBorder.slice(0, 3).every((v) => v > 240), `${jpgBorder}`);
  await page.screenshot({ path: path.join(SHOTS, "custom-07-result.png") });

  // -------------------------------------------- Edit again: photos replace samples
  await go(page, "/custom?step=preview");
  await page.getByText("Showing your 3 photos").waitFor({ timeout: 5000 }).catch(() => {});
  check("Preview: captured photos replace the samples", await page.getByText("Showing your 3 photos").isVisible());

  // ------------------------------------------- Background mode with an opaque JPG
  await go(page, "/custom");
  await page.locator("[data-design-info]").waitFor();
  await page.locator("input[type=file]").first().setInputFiles(file("poster.jpg", "image/jpeg", fx.bg));
  await waitUntil(async () => (await page.locator("[data-design-info]").textContent()).includes("JPG"));
  check("Background: opaque JPG detected as solid design", await page.getByText("Solid design").isVisible());
  await page.getByRole("button", { name: "Place photos" }).click();
  await page.locator("[data-slot]").first().waitFor();
  check("Background: background mode recommended and selected", (await page.locator("[data-mode=background]").getAttribute("aria-checked")) === "true");
  check("Background: landscape design starts with 2 slots in a row", (await page.locator("[data-slot]").count()) === 2);
  // Frame mode on an opaque design warns.
  await page.locator("[data-mode=frame]").click();
  check("Background: frame mode on an opaque design warns", await page.getByText(/no transparent areas/).first().isVisible());
  await page.locator("[data-mode=background]").click();
  await page.getByRole("radio", { name: "1 photo" }).click();
  // Place the single slot over the left grey box exactly.
  await page.locator("[data-slot]").first().click();
  for (const [label, v] of [["W", 480], ["H", 520], ["X", 80], ["Y", 120]]) {
    const f = page.getByLabel(label, { exact: true });
    await f.fill(String(v));
    await f.press("Enter");
  }
  const single = (await slotRects(page))[0];
  check("Background: slot positioned with exact fields", Math.abs(single.x * 1200 - 80) < 1 && Math.abs(single.w * 1200 - 480) < 1 && Math.abs(single.y * 800 - 120) < 1, JSON.stringify(single));
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("[data-use-template]").click();
  await page.waitForURL("**/booth");
  check("Background: booth asks for one photo", await page.getByText("Poster · 1 photo").waitFor().then(() => true, () => false));
  // Photos carried over from the previous template; retake to exercise the 1-photo flow.
  await page.getByText("Looking good!").or(page.getByRole("button", { name: "Start Capture" })).first().waitFor({ timeout: 10000 });
  if (await page.getByText("Looking good!").isVisible()) {
    await waitUntil(async () => await page.getByRole("button", { name: "Retake photo 1" }).isEnabled(), 15000);
    await page.evaluate(() => (window.__captures = 0));
    await page.getByRole("button", { name: "Retake photo 1" }).click();
    check("Background: retake captures one photo", await waitUntil(() => page.evaluate(() => window.__captures === 1), 20000));
    await waitUntil(async () => (await page.getByRole("button", { name: "Continue to Editor" }).count()) > 0, 10000);
  } else {
    check("Background: one photo captured", (await capture(page, 1)) === 1);
  }
  check("Background: one thumbnail", (await page.locator("aside img").count()) === 1);
  await page.getByRole("button", { name: "Continue to Editor" }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await page.locator(resultSel).waitFor({ timeout: 20000 });
  await page.waitForFunction((sel) => document.querySelector(sel)?.complete, resultSel);
  const nat2 = await page.locator(resultSel).evaluate((i) => ({ w: i.naturalWidth, h: i.naturalHeight }));
  check("Background: exported at 1200×800", nat2.w === 1200 && nat2.h === 800, `${nat2.w}×${nat2.h}`);
  const designPx = await samplePixel(page, resultSel, 0.98, 0.5);
  const otherBox = await samplePixel(page, resultSel, 840 / 1200, 0.5);
  const photoPx = await samplePixel(page, resultSel, 320 / 1200, 380 / 800);
  check("Background: design drawn under the photos", Math.abs(designPx[0] - 0xf2) < 6 && Math.abs(designPx[1] - 0xc1) < 6, `${designPx}`);
  check("Background: unused placeholder stays as designed", Math.abs(otherBox[0] - 0x9a) < 6, `${otherBox}`);
  check("Background: photo covers its slot", !(Math.abs(photoPx[0] - 0x9a) < 6 && Math.abs(photoPx[1] - 0x9a) < 6), `${photoPx}`);
  check("Background: no transparency note for opaque designs", !(await page.getByText("PNG keeps the transparent background").isVisible()));

  // ---------------------------------------------- Reload: design is never stored
  await go(page, "/templates");
  await page.locator("[data-custom-card=saved]").waitFor();
  check("Templates: saved design shown in the card", (await page.locator("[data-custom-card=saved]").textContent()).includes("Poster"));
  const stored = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(sessionStorage))) + JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  check("Privacy: no image data in web storage", !/data:image|base64|blob:/.test(stored) && stored.length < 20000, `${stored.length} chars`);
  await page.reload();
  await page.locator("[data-custom-card]").waitFor();
  check("Reload: card asks to upload the design again", (await page.locator("[data-custom-card]").getAttribute("data-custom-card")) === "lost");
  await page.goto(BASE + "/booth");
  check("Reload: booth explains the design was cleared", await page.getByText("Upload your design again").isVisible());
  await page.goto(BASE + "/custom");
  check("Reload: upload stage explains slots were kept", await page.getByText(/Upload the same file to get back your 1 photo slot/).isVisible());
  await page.locator("input[type=file]").first().setInputFiles(file("poster.jpg", "image/jpeg", fx.bg));
  await waitUntil(async () => (await page.getByRole("status").filter({ hasText: "kept" }).count()) > 0);
  check("Reload: re-uploading the same file restores the slot layout", (await page.getByRole("status").filter({ hasText: "kept" }).count()) > 0);

  // ------------------------------------------- Built-in templates still work
  await page.goto(BASE + "/templates");
  await page.getByRole("radio", { name: /Classic Polaroid/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL("**/booth");
  check("Built-in: booth back to four photos", await page.getByText("Classic Polaroid · 4 photos").waitFor().then(() => true, () => false));
  check("Built-in: four thumbnails", await waitUntil(async () => (await page.locator("aside [style*=aspect-ratio]").count()) === 4));

  // --------------------------------------------------------- Responsive
  for (const width of [390, 768]) {
    const p = await context.newPage();
    await p.setViewportSize({ width, height: 860 });
    await p.goto(BASE + "/templates");
    await p.locator("[data-custom-card]").waitFor();
    check(`Responsive ${width}: templates page no horizontal overflow`, await noHorizontalOverflow(p));
    await p.screenshot({ path: path.join(SHOTS, `custom-r-${width}-templates.png`) });
    await p.goto(BASE + "/custom");
    await p.locator("input[type=file]").first().setInputFiles(file("summer-party_frame.png", "image/png", fx.frame));
    await p.locator("[data-design-info]").waitFor();
    check(`Responsive ${width}: upload stage no overflow`, await noHorizontalOverflow(p));
    await p.screenshot({ path: path.join(SHOTS, `custom-r-${width}-upload.png`), fullPage: true });
    await p.getByRole("button", { name: "Place photos" }).click();
    await p.locator("[data-slot]").first().waitFor();
    await p.waitForTimeout(300);
    check(`Responsive ${width}: slot editor no overflow`, await noHorizontalOverflow(p));
    const slotBox = await p.locator("[data-slot]").first().boundingBox();
    check(`Responsive ${width}: slots visible and draggable size`, slotBox && slotBox.width > 40 && slotBox.height > 20, JSON.stringify(slotBox));
    await p.screenshot({ path: path.join(SHOTS, `custom-r-${width}-slots.png`), fullPage: true });
    await p.close();
  }

  check("No console errors", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
  await browser.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log("Failed:\n" + failed.map((f) => `  - ${f.name}${f.detail ? ` (${f.detail})` : ""}`).join("\n"));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
