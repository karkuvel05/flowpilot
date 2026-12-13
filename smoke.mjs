import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:3000", { waitUntil: "networkidle" });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Run demo");
  await p.locator("pre").filter({ hasText: "•" }).waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Toggle theme");
  await p.getByText("Contact list", { exact: true }).click();
  const email = Date.now() + "@example.org";
  async function credentials() {
    await p.locator("[name=email]").fill(email);
    await p.locator("[name=password]").fill("test-only-123");
    await p.locator("form button").first().click();
  }
  await credentials();
  await click("Run");
  await p.locator("pre").filter({ hasText: "ari@example.org" }).waitFor();
  await click("Save workflow");
  await p.locator("details").waitFor();
  await click("Log out");
  await click("Log in");
  await credentials();
  await p.locator("details").waitFor();
  await p.getByRole("button", { name: "Contact list", exact: true }).click();
  assert.equal(await p.locator("select").count(), 3);
  console.log("Smoke checks passed");
} finally {
  await browser.close();
}
