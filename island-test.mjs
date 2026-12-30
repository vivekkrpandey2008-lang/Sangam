import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 700 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(8000);
  await p.addInitScript(() => {
    let enabled = false;
    window.SangamIsland = {
      active: () => enabled,
      settings() {
        enabled = !enabled;
        window.dispatchEvent(new Event("islandchange"));
      },
      playback(title, artist, playing) {
        window.report = { title, artist, playing };
      },
    };
  });
  await p.goto("http://localhost:5173");
  const button = p.getByRole("button", { name: "Sangam Island" });
  await button.tap();
  await p.waitForSelector('.islandButton[aria-pressed="true"]');
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await p.setViewportSize({ width: 384, height: 800 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/workspace/Island-settings.png" });
  await p.getByLabel("Play Road trip", { exact: true }).tap();
  await p.waitForFunction(() => report.playing && report.title === "Safar");
  const command = (detail) =>
    p.evaluate(
      (detail) => dispatchEvent(new CustomEvent("islandcontrol", { detail })),
      detail,
    );
  await command("toggle");
  await p.waitForFunction(() => !report.playing);
  await command("toggle");
  await p.waitForFunction(() => report.playing);
  await command("next");
  await p.waitForFunction(() => report.title === "Baarish Ke Baad");
  await command("previous");
  await p.waitForFunction(() => report.title === "Safar");
  await button.tap();
  await p.waitForSelector('.islandButton[aria-pressed="false"]');
  console.log(
    "Mock bridge enabled, synchronized playback, paused, resumed, skipped forward and back, disabled",
  );
} finally {
  await browser.close();
}
