import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`Idea Machine release workflow at ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: width === 390 ? "reduce" : "no-preference" });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    const cta = page.getByRole("link", { name: "Open Idea Machine" });
    for (let step = 0; step < 8 && !await cta.evaluate(el => el === document.activeElement); step++) {
      await page.keyboard.press("Tab");
    }
    await expect(cta).toBeFocused();
    await page.keyboard.press("Enter");
    await page.locator("#projectName").fill("Last train to daylight");
    await page.locator("#topic").fill("A short film about a night train conductor recording the last dawn of winter.");
    const result = page.waitForResponse(r => r.url().endsWith("/api/generate") && r.request().method() === "POST");
    await page.getByRole("button", { name: /generate release/i }).click();
    const payload = await (await result).json();
    expect(payload.success).toBe(true);
    console.log(`Generation source: ${payload.isSample ? "sample" : "provider"}`);
    if (payload.isSample) await expect(page.getByText("Sample preview")).toBeVisible();
    await page.getByRole("button", { name: "Edit YouTube Titles", exact: true }).click();
    await page.getByRole("textbox", { name: "Edit YouTube Titles text" }).fill("The last winter train");
    await page.getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: "Copy YouTube Titles", exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("The last winter train");
    await expect(page.getByText("The last winter train", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.reload();
    await page.getByRole("button", { name: /Last train to daylight/ }).click();
    await expect(page.getByText("The last winter train", { exact: true })).toBeVisible();
    if (payload.isSample) await expect(page.getByText("Sample preview")).toBeVisible();
    await page.getByRole("link", { name: "History", exact: true }).click();
    await expect(page.getByRole("cell", { name: /Last train to daylight/ })).toBeVisible();
    await page.getByRole("link", { name: "Back to Idea Machine" }).click();
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
  });
}
