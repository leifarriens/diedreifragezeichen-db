/* eslint-disable @eslint-react/rules-of-hooks, react-hooks/rules-of-hooks -- Playwright fixture use is not a React hook. */
import { test as base, expect, type Page } from "@playwright/test";

import { ArchivePage } from "./archive";

// The archive catalogue contains Feuermond (series) and Super-Papagei 2004 (special).
const seriesEpisode = "Folge: Feuermond";
const specialEpisode = "Special: und der Super-Papagei 2004";

function searchParams(page: Page) {
  return new URL(page.url()).searchParams;
}

const test = base.extend<{ archivePage: ArchivePage }>({
  archivePage: async ({ page }, use) => {
    const archivePage = new ArchivePage(page);
    await archivePage.goto();
    await use(archivePage);
  },
});

test.describe("archive", () => {
  test("shows loaded eager and lazy cover images", async ({ archivePage }) => {
    const eagerCover = archivePage
      .getFolgen()
      .locator('img[alt^="Cover für "][loading="eager"]')
      .first();
    const lazyCover = archivePage
      .getFolgen()
      .locator('img[alt^="Cover für "][loading="lazy"]')
      .first();

    for (const cover of [eagerCover, lazyCover]) {
      await cover.scrollIntoViewIfNeeded();
      await expect(cover).toBeVisible();
      await expect(cover).toHaveCSS("opacity", "1");
      await expect
        .poll(() =>
          cover.evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);
    }
  });

  test("finds and opens a folge", async ({ archivePage, page }) => {
    await archivePage.search("feuermond");
    const result = archivePage.getFolge(seriesEpisode);
    await expect(result).toBeVisible();
    await expect(archivePage.getFolgen()).toHaveCount(1);
    const href = await result.getAttribute("href");
    expect(href).toMatch(/^\/folge\/\d+$/);
    if (!href) throw new Error("Episode has no destination");
    const destination = new URL(href, page.url()).href;
    await result.click();
    await expect(page).toHaveURL(destination);
    await expect(
      page.getByRole("heading", { level: 1, name: /Feuermond/ }),
    ).toBeVisible();
  });

  test("filters episodes by type and resets the archive", async ({
    archivePage,
  }) => {
    const series = archivePage.getFolge(seriesEpisode);
    const special = archivePage.getFolge(specialEpisode);

    await expect(series).toBeVisible();
    await expect(special).toBeVisible();

    await archivePage.selectType("serie");
    await expect(archivePage.folgenTypeSelect).toContainText("Serie");
    await expect(series).toBeVisible();
    await expect(special).toHaveCount(0);

    await archivePage.resetFilters();
    await expect(archivePage.folgenTypeSelect).toContainText("z.B. Specials");
    await expect(special).toBeVisible();
    await expect(archivePage.resetFilterButton).toHaveCount(0);
  });

  test("restores a shared search and filter after reload", async ({
    archivePage,
    page,
  }) => {
    await archivePage.search("feuermond");
    await expect.poll(() => searchParams(page).get("q")).toBe("feuermond");
    await archivePage.selectType("serie");
    await expect
      .poll(() => searchParams(page).getAll("type"))
      .toEqual(["serie"]);
    await expect(archivePage.getFolge(specialEpisode)).toHaveCount(0);
    await expect(archivePage.getFolge(seriesEpisode)).toBeVisible();

    await page.reload();
    await expect(archivePage.searchInput).toHaveValue("feuermond");
    await expect(archivePage.folgenTypeSelect).toContainText("Serie");
    await expect(archivePage.getFolge(specialEpisode)).toHaveCount(0);
    await expect(archivePage.getFolge(seriesEpisode)).toBeVisible();

    await archivePage.resetFilters();
    await expect(archivePage.searchInput).toHaveValue("");
    await expect.poll(() => searchParams(page).has("q")).toBe(false);
    await expect.poll(() => searchParams(page).has("type")).toBe(false);
    await expect(archivePage.getFolge(seriesEpisode)).toBeVisible();
  });

  test("recovers from a search with no results", async ({ archivePage }) => {
    const series = archivePage.getFolge(seriesEpisode);
    await expect(series).toBeVisible();

    await archivePage.search("zzqxvnoplkmwxyz");
    await expect(archivePage.getNoResults()).toBeVisible();
    await expect(series).toHaveCount(0);

    await archivePage.resetFilters();
    await expect(series).toBeVisible();
    await expect(archivePage.getNoResults()).toHaveCount(0);
  });
});
