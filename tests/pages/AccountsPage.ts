import { Page, Locator } from "@playwright/test";

export class AccountsPage {
  readonly page: Page;
  readonly accountOverviewLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.accountOverviewLink = page.locator("a[href*='overview']");
  }

  async goToOverview(): Promise<void> {
    await this.accountOverviewLink.click();
  }

  async getBalance(accountId: string): Promise<number> {
    const balanceText = await this.page
      .locator(`//a[text()="${accountId}"]/parent::td/following-sibling::td[1]`)
      .textContent();

    const numeric = balanceText ? parseFloat(balanceText.replace(/[$,]/g, "")) : NaN;
    return numeric;
  }
}
