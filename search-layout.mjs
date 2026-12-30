import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 384, height: 800 },
    deviceScaleFactor: 1.5,
  });
  await page.goto("http://localhost:5173");
  await page.getByText("Search", { exact: true }).tap();
  const field = page.locator(".search");
  await field.waitFor();
  assert.equal(
    await field.evaluate((e) => e === document.activeElement),
    false,
  );
  async function check(width, height) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const result = await page.evaluate(() => {
      const bounds = Array.from(
        document.querySelectorAll(
          ".dock, .dock button,footer,footer button,.finder",
        ),
      ).map((e) => e.getBoundingClientRect());
      return {
        scale: visualViewport.scale,
        fit: bounds.every(
          (b) =>
            b.left >= 0 &&
            b.right <= innerWidth + 1 &&
            b.bottom <= innerHeight + 1 &&
            b.top >= 0,
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
        font: getComputedStyle(document.querySelector(".search")).fontSize,
      };
    });
    console.log(width, height, result);
    assert.deepEqual(result, {
      scale: 1,
      fit: true,
      overflow: 0,
      font: "17px",
    });
  }
  await check(384, 800);
  await page.screenshot({ path: "/workspace/Sangam-search-1.3.2.png" });
  await field.tap();
  await check(384, 350);
  const scroller = page.locator("main");
  const bar = await page.locator(".dock").boundingBox();
  assert.ok(
    await scroller.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop > 0;
    }),
  );
  assert.deepEqual(await page.locator(".dock").boundingBox(), bar);
  assert.equal(
    await page.evaluate(
      () =>
        document.scrollingElement.scrollHeight -
        document.documentElement.clientHeight,
    ),
    0,
  );
  await scroller.evaluate((el) => (el.scrollTop = 0));
  await field.fill("Safar");
  await check(384, 442);
  await page.screenshot({ path: "/tmp/keyboard.png" });
  await field.fill("a".repeat(120));
  await check(320, 400);
  await check(360, 444);
  await field.press("Enter");
  assert.equal(
    await field.evaluate((e) => e === document.activeElement),
    false,
  );
  await check(360, 800);
  await check(412, 915);
  for (const theme of ["light", "dark"]) {
    await page.locator('[title="Switch theme"]').tap();
    const brand = page.locator("." + theme + " .brand b .mist").first();
    await brand.waitFor({ timeout: 2500 });
    assert.equal(
      await brand.evaluate((e) => getComputedStyle(e).animationName),
      "blurReveal",
    );
    await brand.evaluate((e) =>
      Promise.all(e.getAnimations().map((a) => a.finished)),
    );
    assert.equal(await brand.evaluate((e) => getComputedStyle(e).opacity), "1");
    console.log(theme, "fade passed");
  }
} finally {
  await browser.close();
}
