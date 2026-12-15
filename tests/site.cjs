const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const url = new URL(process.env.SITE_URL || "http://127.0.0.1:8768/").href;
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
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 || !response.url().startsWith(url))
      failures.push(response.url());
  });
  await page.goto(url);
  await checkLogo(page);
  await page.evaluate(() => document.fonts.ready);
  const press = (locator) => (mobile ? page.tap(locator) : page.click(locator));
  assert.deepEqual(
    await page
      .locator("script[src]")
      .evaluateAll((scripts) =>
        scripts.map((s) => s.getAttribute("src")).sort(),
      ),
    ["src/home.js", "src/winter.js"],
  );
  assert.equal(await page.locator("#board").count(), 0);
  assert.equal(await page.locator("video").getAttribute("preload"), "none");
  const playing = () =>
    page.waitForFunction(
      () => {
        const video = document.querySelector("video");
        return (
          !video.paused && video.currentTime > 0 && video.videoWidth === 960
        );
      },
      null,
      { timeout: 12000 },
    );
  await press("header .music");
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0,
  );
  assert.equal(await page.textContent(".music span"), "Music on");
  await press(mobile ? "#tree" : ".intro .play");
  await playing();
  await press("dialog .music");
  await page.waitForFunction(() => document.querySelector("audio").paused);
  assert.equal(await page.textContent(".music span"), "Music off");
  await press("#close");
  await page.waitForFunction(() => document.querySelector("video").paused);
  assert.equal(await page.locator("video").evaluate((v) => v.currentTime), 0);
  if (mobile) await press("#menu");
  await press('nav a[href="#how-to-play"]');
  await press("#how-to-play button");
  await playing();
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
  assert.deepEqual(failures, []);
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [768, 1024],
    [844, 390],
    [1366, 810],
  ]) {
    await page.setViewportSize({ width, height });
    const play = await page.locator(".intro .play").boundingBox();
    assert.ok(play.y + play.height <= height);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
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
  } finally {
    await browser.close();
  }
})();
