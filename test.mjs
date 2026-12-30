import { chromium } from "playwright-core";
let b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-webgl"],
});
let p = await b.newPage({ viewport: { width: 1360, height: 900 } });
p.on("pageerror", console.error);
await p.goto("http://localhost:5173");
await p.waitForTimeout(550);
await p.screenshot({ path: "/tmp/home.png" });
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/mobile.png" });
await p.locator("footer .song").click({ timeout: 2000 });
await p.click(".primary");
if ((await p.locator("aside").boundingBox()).height !== 844)
  throw Error("Player height");
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/player.png" });
await p.waitForTimeout(800);
console.log(
  await p.locator("aside").innerText(),
  await p.locator("aside input").first().inputValue(),
);
await p.click("aside .mobile");
await p.getByText("Library", { exact: true }).click();
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/library.png" });
await p.getByText("Artists", { exact: true }).click();
await p.getByRole("button", { name: "Meera Rao" }).click();
await p.click('[title="Switch theme"]');
await p.getByText("Search", { exact: true }).click();
await p.waitForTimeout(350);
await p.screenshot({ path: "/tmp/light.png" });
await p.fill(".search", "Safar");
console.log(await p.locator("article").innerText());
await p.setInputFiles("#files", "public/1.mp3");
await p.getByText("On this device", { exact: true }).waitFor({ timeout: 3000 });
await p.reload();
await p.getByText("Search", { exact: true }).click();
await p.getByText("On this device", { exact: true }).waitFor({ timeout: 3000 });
console.log("Import persisted");
await p.getByText("Home", { exact: true }).click();
await p.getByLabel("Play Road trip", { exact: true }).click();
await p
  .locator("footer .song")
  .filter({ hasText: "Safar" })
  .waitFor({ timeout: 3500 });
await p.getByLabel("Focus", { exact: true }).click();
await p.locator(".batch").getByText("Play").click();
await p
  .locator("footer .song")
  .filter({ hasText: "Chandni Raat" })
  .waitFor({ timeout: 3500 });
await p.locator(".batch").getByText("Shuffle").click();
await p.locator("footer .song").click();
await p.locator("aside .on[title=Shuffle]").waitFor({ timeout: 3500 });
console.log("Playlist controls passed");
await p.locator("aside [title=Next]").click();
await p
  .locator("aside h2.nameFade .mist")
  .first()
  .evaluate(async (e) => {
    if (getComputedStyle(e).animationName !== "blurReveal")
      throw Error("Missing fade");
    await Promise.all(e.getAnimations().map((a) => a.finished));
  });
console.log("Track fade passed");
await b.close();
