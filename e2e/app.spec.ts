import { test, expect } from "@playwright/test";

test.describe("MoonStudio public surface", () => {
  test("landing page renders with MoonStudio branding and hero headline", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/MoonStudio/);
    await expect(page.getByText("MoonStudio").first()).toBeVisible({ timeout: 15_000 });
  });

  test("navigation routes all resolve without 404", async ({ page }) => {
    for (const path of ["/", "/workspace", "/workspace/history", "/workspace/settings"]) {
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(400);
    }
  });
});

test.describe("Workspace generation flow", () => {
  test("generates a release package and renders output", async ({ page }) => {
    await page.goto("/workspace");
    await page.getByRole("button", { name: /generate release/i }).click();
    await expect(page.getByText("Sample preview")).toBeVisible({ timeout: 20_000 });
    await expect(
      page.getByRole("heading", { name: "YouTube Titles" }),
    ).toBeVisible({ timeout: 20_000 });
  });

  test("missing API credentials shows labeled sample preview", async ({ page }) => {
    await page.goto("/workspace");
    await page.getByRole("button", { name: /generate release/i }).click();
    await expect(page.getByText("Sample preview")).toBeVisible({ timeout: 20_000 });
  });

  test("generation rate limit returns 429 once the window budget is exhausted", async ({
    page,
  }) => {
    let saw429 = false;
    for (let i = 0; i < 30; i++) {
      const res = await page.request.post("/api/generate", {
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.77",
        },
        data: JSON.stringify({
          input: {
            projectName: "Rate Limit Probe",
            topic: "A creative brief used to probe the generation rate limit endpoint",
            contentType: "short_film",
            genre: "Ambient",
            mood: "Dreamy",
            targetAudience: "listeners",
            language: "English",
            creativeTone: "Cinematic",
            keywords: "probe",
          },
        }),
      });
      if (res.status() === 429) {
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
  });
});

test.describe("Workspace input validation", () => {
  test("blocks generation when required creative brief fields are empty", async ({
    page,
  }) => {
    await page.goto("/workspace");
    const projectName = page.locator("#projectName");
    await projectName.fill("");
    await page.getByRole("button", { name: /generate release/i }).click();
    await expect(
      page.getByText(/Please fix the highlighted fields/i),
    ).toBeVisible();
  });
});

test.describe("Browser storage resilience", () => {
  test("corrupted release storage does not crash the app", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("moonstudio_releases", "{not valid json!!!");
      } catch {
        // ignore
      }
    });
    await page.goto("/workspace");
    await expect(
      page.getByRole("heading", { name: "Generate your first release" }),
    ).toBeVisible({ timeout: 15_000 });
  });
});

test.describe("Responsive and motion", () => {
  test("mobile viewport (390px) has no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("reduced motion mode renders landing page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByText("MoonStudio").first()).toBeVisible({ timeout: 15_000 });
  });
});
