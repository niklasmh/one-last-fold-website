const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const url = new URL(process.env.SITE_URL || "http://127.0.0.1:8768/").href;
const store = "https://apps.apple.com/app/one-last-fold/id6849230861";
async function waitForFold(page, index) {
  await page.waitForFunction(
    (n) =>
      document.querySelectorAll(".pips .filled").length === n &&
      document.querySelector("#tree").getAttribute("aria-busy") === "false",
    index,
  );
}

async function checkFoldQueue(browser) {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/roll-1.webp", async (route) => {
    await held;
    await route.continue();
  });
  // A failed animation still lands on its matching reduced-motion frame.
  await page.route("**/roll-2.webp", (route) => route.abort());
  await page.route("**/fold-2.webp", (route) => route.abort(), { times: 1 });
  await page.goto(url);
  const pressSeveral = () =>
    page.evaluate(() => {
      const tree = document.querySelector("#tree");
      for (let i = 0; i < 9; i++) tree.click();
    });
  await pressSeveral();
  assert.equal(await page.locator(".pips .filled").count(), 0);
  assert.equal(await page.isVisible("#tree img"), true);
  await page.click("#reset");
  release();
  await page.click("#tree");
  await waitForFold(page, 1);
  assert.equal(await page.isVisible("#tree canvas"), true);
  await page.click("#tree");
  await page.waitForSelector(".loadFailed");
  await waitForFold(page, 1);
  assert.match(await page.innerText("#progress"), /retry/);
  const fallback = page.waitForRequest("**/fold-2.webp");
  await page.click("#tree");
  await fallback;
  await waitForFold(page, 2);
  await pressSeveral();
  await page.waitForFunction(
    () => document.querySelectorAll(".pips .filled").length === 5,
  );
  assert.doesNotMatch(await page.innerText("#progress"), /All wrapped/);
  await page.click("#reset");
  await waitForFold(page, 0);
  assert.equal(await page.isVisible("#tree canvas"), false);
  await pressSeveral();
  await waitForFold(page, 6);
  assert.match(await page.innerText("#progress"), /All wrapped/);
  const treePixels = () =>
    page.locator("#tree canvas").evaluate((canvas) => canvas.toDataURL());
  const finalFrame = await treePixels();
  await page.click("#tree");
  await pressSeveral();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await waitForFold(page, 6);
  await page.evaluate(() => window.scrollTo(0, 0));
  assert.ok(
    (await treePixels()) === finalFrame,
    "Final frame changed after scrolling",
  );
  await page.close();
  console.log("Fast taps, slow downloads, retry, reset and scrolling passed");
}

async function checkLogo(page) {
  const icon = new URL("assets/icon.png", url).href;
  const brand = await page
    .locator("header .brand img")
    .evaluate(async (image) => {
      await image.decode();
      return [image.src, image.naturalWidth, image.naturalHeight];
    });
  assert.deepEqual(brand, [icon, 512, 512]);
  for (const rel of ["icon", "apple-touch-icon"]) {
    const href = await page
      .locator(`link[rel="${rel}"]`)
      .evaluate((link) => link.href);
    assert.equal(href, icon);
  }
}
async function checkHeader(page, mobile) {
  const menu = page.locator("#menu");
  const links = page.locator("#links");
  assert.equal(await menu.isVisible(), mobile);
  assert.equal(await links.isVisible(), !mobile);
  if (!mobile) return;

  const title = await page.locator("#title").boundingBox();
  await menu.focus();
  await page.keyboard.press("Enter");
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  assert.equal(
    await page.locator("#links a:focus").getAttribute("href"),
    "#gifts",
  );
  assert.deepEqual(await page.locator("#title").boundingBox(), title);
  await page.keyboard.press("Escape");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.ok(await page.locator("#menu:focus").count());

  await menu.tap();
  assert.ok(await links.isVisible());
  await page.touchscreen.tap(5, title.y + title.height);
  assert.equal(await links.isVisible(), false);
}

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 810 },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
  });
  const failures = [];
  const media = [];
  page.on("request", (request) => {
    if (/\.(mp4|mp3)$/.test(request.url())) media.push(request.url());
  });
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 || !response.url().startsWith(url))
      failures.push(response.url());
  });
  await page.goto(url);
  await checkLogo(page);
  await page.evaluate(() => document.fonts.ready);
  await checkHeader(page, mobile);
  const press = (locator) => (mobile ? page.tap(locator) : page.click(locator));
  assert.deepEqual(
    await page
      .locator("script[src]")
      .evaluateAll((scripts) =>
        scripts.map((s) => s.getAttribute("src").split("?")[0]),
      ),
    ["src/home.js", "src/tree.js"],
  );
  assert.equal(await page.locator("#board").count(), 0);
  assert.equal(await page.locator("video").getAttribute("preload"), "none");
  assert.deepEqual(media, [], "Music and video must load only on request");
  const playing = (clip) =>
    page.waitForFunction(
      (name) => {
        const video = document.querySelector("video");
        return (
          video.currentSrc.endsWith(`/${name}.mp4`) &&
          !video.paused &&
          video.currentTime > 0 &&
          video.videoWidth === (name === "letter" ? 960 : 1200)
        );
      },
      clip,
      { timeout: 12000 },
    );
  await press("header .music");
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0,
  );
  assert.equal(await page.textContent(".music span"), "Music on");
  const links = await page
    .locator('a[href*="apps.apple.com"]')
    .evaluateAll((nodes) => nodes.map((a) => a.href));
  assert.deepEqual(links, [store, store]);
  assert.equal(await page.locator('a[href*="play.google.com"]').count(), 0);
  assert.match(await page.innerText(".platforms"), /Free on iPhone and iPad/);
  assert.equal(await page.locator(".gallery img").count(), 3);
  assert.ok(await page.isDisabled("#reset"));
  await press("#tree");
  await press("#reset");
  assert.equal(await page.locator(".pips .filled").count(), 0);
  for (let i = 1; i <= 6; i++) {
    await press(i % 2 ? "#tree" : "#step");
    await waitForFold(page, i);
    assert.ok(await page.isVisible("#tree canvas"));
    assert.equal(await page.locator(".pips .filled").count(), i);
  }
  const moves = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => new URL(entry.name).pathname.split("/").pop()),
  );
  assert.equal(
    moves.some((file) => file.startsWith("roll-")),
    !mobile,
  );
  assert.ok(moves.includes(mobile ? "fold-6.webp" : "roll-8.webp"));
  assert.match(await page.innerText("#progress"), /All wrapped/);
  await page.focus("#step");
  await page.keyboard.press("Enter");
  assert.ok(await page.isVisible("#tree img"));
  assert.equal(
    await page.getAttribute("#tree img", "src"),
    "assets/puzzles/fold-0.webp",
  );
  await press(".intro .play");
  await playing("all-aboard");
  assert.equal(
    await page.getAttribute("dialog .music", "aria-pressed"),
    "true",
  );
  await press("#ending");
  await playing("all-aboard-solved");
  await press("#ending");
  await playing("all-aboard");
  await press("#nextFilm");
  await playing("northern-dance");
  await press("#ending");
  await playing("northern-dance-solved");
  await press("dialog .music");
  await page.waitForFunction(() => document.querySelector("audio").paused);
  assert.equal(await page.textContent(".music span"), "Music off");
  await press("#close");
  await page.waitForFunction(() => document.querySelector("video").paused);
  assert.equal(await page.locator("video").evaluate((v) => v.currentTime), 0);
  await press('.gallery [data-film="crosswinds"]');
  await playing("crosswinds");
  await press("#ending");
  await playing("crosswinds-solved");
  await press("#close");
  if (mobile) await press("#menu");
  await press('nav a[href="#how-to-play"]');
  await press("#how-to-play button");
  await playing("letter");
  assert.equal(await page.isVisible("#ending"), false);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [1366, 810],
  ]) {
    await page.setViewportSize({ width, height });
    const video = await page.locator("video").boundingBox();
    assert(video.y >= 0 && video.y + video.height <= height);
  }
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").isVisible(), false);
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await press('footer a[href="support/"]');
  await page.waitForURL(`${url}support/`);
  await checkLogo(page);
  assert.equal(
    await page.getAttribute('main a[href*="apps.apple.com"]', "href"),
    store,
  );
  await press(".examples summary");
  await page.locator(".examples img").evaluateAll(async (images) => {
    await Promise.all(
      images.map((image) => {
        image.loading = "eager";
        return image.decode();
      }),
    );
  });
  assert.equal(
    await page.locator('a[href="mailto:privacy@nikkapp.com"]').count(),
    1,
  );
  await press('footer a[href="../privacy/"]');
  await page.waitForURL(`${url}privacy/`);
  await checkLogo(page);
  assert.equal(await page.textContent("h1"), "Privacy policy");
  assert.doesNotMatch(await page.innerText("main"), /local preview/i);
  await page.goto(new URL("privacy.html", url).href);
  await page.waitForURL(new URL("privacy/", url).href);
  assert.equal(await page.textContent("h1"), "Privacy policy");
  await press(".brand");
  await page.waitForURL(`${url}`);
  assert.equal(page.url(), url);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [768, 1024],
    [812, 600],
    [844, 390],
    [1024, 768],
    [1366, 810],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    const bar = await page.locator(".bar").boundingBox();
    const brand = await page.locator(".brand").boundingBox();
    const tools = await page.locator(".tools").boundingBox();
    const links = await page.locator("#links").boundingBox();
    assert.ok(
      brand.x + brand.width <= (links || tools).x,
      `Brand overlaps at ${width}`,
    );
    if (links)
      assert.ok(
        links.x + links.width <= tools.x,
        `Navigation overlaps at ${width}`,
      );
    assert.ok(tools.x + tools.width <= bar.x + bar.width);
    const edition = await page.locator(".edition").boundingBox();
    assert.ok(
      edition.y >= bar.y + bar.height,
      `Header covers the title at ${width}`,
    );
    const play = await page.locator(".intro .play").boundingBox();
    assert.ok(play.y + play.height <= height);
    const tree = await page.locator("#tree").boundingBox();
    const badge = await page.locator(".intro .platforms").boundingBox();
    assert.ok(
      tree.y >= badge.y + badge.height || tree.x > play.x + play.width,
      `Preview covers the controls at ${width}`,
    );
    const caption = await page.locator(".demoControls").boundingBox();
    assert.ok(
      caption.y + caption.height <=
        (await page
          .locator(".hero")
          .evaluate((e) => e.getBoundingClientRect().bottom)),
      "Preview gets clipped",
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  assert.deepEqual(failures, []);
  await page.close();
  console.log(
    mobile
      ? "Touch and reduced motion passed"
      : "Desktop and animations passed",
  );
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    await check(browser, false);
    await check(browser, true);
    await checkFoldQueue(browser);
  } finally {
    await browser.close();
  }
})();
