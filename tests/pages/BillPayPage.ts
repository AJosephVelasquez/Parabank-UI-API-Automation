import { Page, Locator, expect } from "@playwright/test";
import type { BillPayData } from "../utils/APIUtils";

export class BillPayPage {
  readonly page: Page;
  readonly billPayLink: Locator;
  readonly billPaymentHeader: Locator;
  readonly payeeName: Locator;
  readonly address: Locator;
  readonly city: Locator;
  readonly state: Locator;
  readonly zipCode: Locator;
  readonly phoneNumber: Locator;
  readonly accountNumber: Locator;
  readonly verifyAccount: Locator;
  readonly amount: Locator;
  readonly fromAccountDropdown: Locator;
  readonly sendPaymentButton: Locator;
  readonly completionHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.billPayLink = page.locator('a:has-text("Bill Pay")');
    this.billPaymentHeader = page.getByRole("heading", { name: "Bill Payment Service" });
    this.payeeName = page.locator('xpath=//input[@name="payee.name"]');
    this.address = page.locator('xpath=//input[@name="payee.address.street"]');
    this.city = page.locator('xpath=//input[@name="payee.address.city"]');
    this.state = page.locator('xpath=//input[@name="payee.address.state"]');
    this.zipCode = page.locator('xpath=//input[@name="payee.address.zipCode"]');
    this.phoneNumber = page.locator('xpath=//input[@name="payee.phoneNumber"]');
    this.accountNumber = page.locator('xpath=//input[@name="payee.accountNumber"]');
    this.verifyAccount = page.locator('xpath=//input[@name="verifyAccount"]');
    this.amount = page.locator('xpath=//input[@name="amount"]');
    this.fromAccountDropdown = page.locator('select[name="fromAccountId"]');
    this.sendPaymentButton = page.getByRole("button", { name: "Send Payment" });
    this.completionHeader = page.getByRole("heading", { name: "Bill Payment Complete" });
  }

  async navigateToBillPay(): Promise<void> {
    await this.billPayLink.click();
    await expect(this.billPaymentHeader).toBeVisible();
  }

  async fillBillPaymentForm(payeeData: BillPayData, accountId: string, amount: number | string): Promise<void> {
    const amountStr = typeof amount === "number" ? amount.toString() : amount;

    await this.payeeName.fill(payeeData.name);
    await this.address.fill(payeeData.address);
    await this.city.fill(payeeData.city);
    await this.state.fill(payeeData.state);
    await this.zipCode.fill(payeeData.zipCode);
    await this.phoneNumber.fill(payeeData.phone);
    await this.accountNumber.fill(accountId);
    await this.verifyAccount.fill(accountId);
    await this.amount.fill(amountStr);
    await this.fromAccountDropdown.selectOption(accountId);
  }

  async sendPayment(): Promise<void> {
    await this.sendPaymentButton.click();
    await expect(this.completionHeader).toBeVisible();
    console.log("Bill payment completed successfully.");
  }

  async completeBillPayment(payeeData: BillPayData, accountId: string, amount: number | string): Promise<void> {
    await this.fillBillPaymentForm(payeeData, accountId, amount);
    await this.sendPayment();
  }
}
