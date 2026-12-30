import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const p = await b.newPage({
    viewport: { width: 268, height: 143 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.addInitScript(() => {
    window.calls = [];
    window.IslandControls = {
      command(value) {
        calls.push(value);
        if (value === "load")
          window.updateSong("Baarish Ke Baad", "Neel Sagar", true, 4);
      },
    };
  });
  await p.goto("http://localhost:5173/island.html");
  await p.waitForFunction(() => calls.includes("ready"));
  await p.screenshot({
    clip: { x: 101, y: 0, width: 66, height: 32 },
    path: "/tmp/mini.png",
    omitBackground: true,
  });
  await p.getByLabel(/Open Sangam Island/).tap();
  await p.setViewportSize({ width: 268, height: 143 });
  await p.waitForTimeout(550);
  await p.screenshot({
    clip: { x: 0, y: 31, width: 268, height: 112 },
    path: "/tmp/open.png",
    omitBackground: true,
  });
  for (let label of [
    "Previous",
    "Pause",
    "Next",
    "Collapse Sangam Island",
    "Hide Sangam Island",
  ])
    await p.getByLabel(label, { exact: true }).tap();
  assert.deepEqual(await p.evaluate(() => calls), [
    "load",
    "ready",
    "open",
    "previous",
    "toggle",
    "next",
    "collapse",
    "hide",
  ]);
  await p.evaluate(() => updateSong("Subah ".repeat(20), "Sangam", false, 0));
  await p.getByLabel("Play", { exact: true }).tap();
  console.log("Overlay commands passed");
} finally {
  await b.close();
}
