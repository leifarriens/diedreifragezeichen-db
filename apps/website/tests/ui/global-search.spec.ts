import { expect, test } from "@playwright/test";

test.describe("global search", () => {
  test("keeps the header search at 40px on archive and Folge pages", async ({
    page,
  }) => {
    for (const pathname of ["/", "/folge/1"]) {
      await page.goto(pathname);
      const search = page.getByLabel("Folgen Archiv durchsuchen");
      await expect(search).toBeVisible();
      expect((await search.boundingBox())?.height).toBe(40);
    }
  });

  test("open the global search and get results", async ({ page }) => {
    await page.goto("/folge/1");
    await page
      .getByRole("button", { name: "Folgen Archiv durchsuchen" })
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Folgen Archiv durchsuchen").fill("feuermond");

    const result = dialog.getByRole("link", { name: /Feuermond/i }).first();
    await expect(result).toBeVisible();
    const href = await result.getAttribute("href");
    expect(href).toMatch(/^\/folge\/\d+$/);
    if (!href) throw new Error("Search result has no destination");
    const destination = new URL(href, page.url()).href;
    await result.click();
    await expect(page).toHaveURL(destination);
    await expect(
      page.getByRole("heading", { level: 1, name: /Feuermond/i }),
    ).toBeVisible();
  });
});
