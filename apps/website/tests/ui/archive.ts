import type { FolgeType } from "@ddfdb/core/search";
import type { Locator, Page } from "@playwright/test";

export class ArchivePage {
  public readonly folgenTypeSelect: Locator;
  public readonly resetFilterButton: Locator;
  public readonly searchInput: Locator;

  constructor(public readonly page: Page) {
    this.searchInput = this.page.getByRole("textbox", {
      name: "Folgen Archiv durchsuchen",
    });
    this.folgenTypeSelect = this.page.getByRole("combobox", {
      name: "Folgenart",
    });
    this.resetFilterButton = this.page
      .getByRole("region", { name: "Archivfilter" })
      .getByRole("button", { name: "Filter zurücksetzen" });
  }

  getFolge(name: string) {
    return this.page.getByRole("link", { exact: true, name });
  }

  getFolgen() {
    return this.page.getByRole("article");
  }

  getNoResults() {
    return this.page.getByText("Keine Folgen gefunden", { exact: true });
  }

  async goto() {
    return this.page.goto("/");
  }

  async resetFilters() {
    return this.resetFilterButton.click();
  }

  async search(text: string) {
    await this.searchInput.fill(text);
  }

  async selectType(type: FolgeType) {
    await this.page.getByRole("combobox", { name: "Folgenart" }).click();
    await this.page.getByRole("option", { name: type }).click();
    await this.page.keyboard.press("Escape");
  }
}
