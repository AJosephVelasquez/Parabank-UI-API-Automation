import { expect, APIRequestContext } from "@playwright/test";

export interface Account {
  id: string;
  balance: string;
}

export interface BillPayData {
  name: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
}

export interface CustomerDetails {
  customerId: string;
  accountType: string;
  depositedAmount: number;
  amountToTransfer: number;
  username?: string;
  password?: string;
  billPay?: BillPayData;
}

export class APIUtils {
  private apiContext: APIRequestContext;
  customerId: string;
  accountType: string;
  depositedAmount: number;
  amountToTransfer: number;

  initialAccountId: string | null = null;
  newAccountId: string | null = null;
  accounts: Account[] = [];

  constructor(apiContext: APIRequestContext, customerDetails: CustomerDetails) {
    this.apiContext = apiContext;
    this.customerId = customerDetails.customerId;
    this.accountType = customerDetails.accountType;
    this.depositedAmount = customerDetails.depositedAmount;
    this.amountToTransfer = customerDetails.amountToTransfer;
  }

  async customerAccount(): Promise<Account[]> {
    const response = await this.apiContext.get(
      `https://parabank.parasoft.com/parabank/services/bank/customers/${this.customerId}/accounts`
    );
    expect(response.ok()).toBeTruthy();

    const xmlText = await response.text();
    // xmldom has partial typings; treat as any for simplicity
    const { DOMParser } = await import("xmldom");
    const parser: any = new DOMParser();
    const xmlDoc: any = parser.parseFromString(xmlText, "text/xml");

    const accountNodes = xmlDoc.getElementsByTagName("account");
    this.accounts = [];

    for (let i = 0; i < accountNodes.length; i++) {
      const acc = accountNodes[i];
      const id = acc.getElementsByTagName("id")[0].textContent;
      const balance = acc.getElementsByTagName("balance")[0].textContent;
      this.accounts.push({ id, balance });
    }

    if (!this.initialAccountId && this.accounts.length > 0) {
      this.initialAccountId = this.accounts[0].id;
    }

    return this.accounts;
  }

  async createCustomerAccount(): Promise<string | null> {
    if (!this.initialAccountId) {
      await this.customerAccount();
    }

    const response = await this.apiContext.post(
      `https://parabank.parasoft.com/parabank/services/bank/createAccount?customerId=${this.customerId}&newAccountType=${this.accountType}&fromAccountId=${this.initialAccountId}`
    );

    expect(response.ok()).toBeTruthy();

    const xmlText = await response.text();
    const { DOMParser } = await import("xmldom");
    const parser: any = new DOMParser();
    const xmlDoc: any = parser.parseFromString(xmlText, "text/xml");

    const idNode = xmlDoc.getElementsByTagName("id")[0];
    this.newAccountId = idNode ? idNode.textContent : null;

    return this.newAccountId;
  }

  async depositFunds(): Promise<string> {
    if (!this.newAccountId) {
      throw new Error("No new account available. Call createCustomerAccount first.");
    }

    const response = await this.apiContext.post(
      `https://parabank.parasoft.com/parabank/services/bank/deposit?accountId=${this.newAccountId}&amount=${this.depositedAmount}`
    );

    expect(response.ok()).toBeTruthy();

    const responseBody = await response.text();
    const expectedMessage = `Successfully deposited $${this.depositedAmount} to account #${this.newAccountId}`;
    expect(responseBody).toContain(expectedMessage);

    return responseBody;
  }

  async transferFunds(): Promise<string> {
    if (!this.newAccountId || !this.initialAccountId) {
      throw new Error("Missing accounts. Ensure accounts are created and available.");
    }

    const response = await this.apiContext.post(
      `https://parabank.parasoft.com/parabank/services/bank/transfer?fromAccountId=${this.newAccountId}&toAccountId=${this.initialAccountId}&amount=${this.amountToTransfer}`
    );

    if (!response.ok()) {
      const body = await response.text();
      throw new Error(`Transfer failed: status=${response.status} body=${body}`);
    }

    const responseBody = await response.text();
    const expectedMessage = `Successfully transferred $${this.amountToTransfer} from account #${this.newAccountId} to account #${this.initialAccountId}`;
    expect(responseBody).toContain(expectedMessage);

    return responseBody;
  }
}
