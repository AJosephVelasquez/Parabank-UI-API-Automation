import { test, expect, request } from "@playwright/test";
import { APIUtils, type CustomerDetails, type Account } from "./utils/APIUtils";
import { registerAndFetchCustomerId } from "./utils/getCustomerId";
import { LoginPage } from "./pages/LoginPage";
import { AccountsPage } from "./pages/AccountsPage";
import { BillPayPage } from "./pages/BillPayPage";
import customerInfo from "./resources/customerInfo.json";

let apiUtils: APIUtils;
let user: { customerId: string; username: string; password: string };
let customerDetails: CustomerDetails;

test.beforeAll(async ({ browserName }) => {
  user = await registerAndFetchCustomerId(browserName as "chromium" | "firefox" | "webkit");

  customerDetails = {
    customerId: user.customerId,
    username: user.username,
    password: user.password,
    accountType: customerInfo.customer.accountType,
    depositedAmount: customerInfo.customer.depositedAmount,
    amountToTransfer: customerInfo.customer.amountToTransfer,
    billPay: customerInfo.customer.billPay,
  };

  const apiContext = await request.newContext();
  apiUtils = new APIUtils(apiContext, customerDetails);

  const initialAccounts = await apiUtils.customerAccount();
  console.log("Initial Customer Accounts:", initialAccounts);

  const newAccountId = await apiUtils.createCustomerAccount();
  console.log(`New account created with ID: ${newAccountId}`);

  const depositMsg = await apiUtils.depositFunds();
  console.log(depositMsg);

  const transferMsg = await apiUtils.transferFunds();
  console.log(transferMsg);

  const postTransferAccounts = await apiUtils.customerAccount();
  console.log("Customer Accounts after transfer:", postTransferAccounts);
});

test("Parabank API + UI flow", async ({ page }) => {
  const loginPage = new LoginPage(page);
  const accountsPage = new AccountsPage(page);
  const billPayPage = new BillPayPage(page);

  await loginPage.goto();
  await loginPage.login(customerDetails.username!, customerDetails.password!);
  console.log(`Logged in as ${customerDetails.username}`);

  await accountsPage.goToOverview();

  const accounts = await apiUtils.customerAccount();
  console.log("Customer Accounts (UI verification):", accounts);

  for (const acc of accounts) {
    const uiBalance = await accountsPage.getBalance(acc.id);
    const normalizedAPI = parseFloat(acc.balance);
    expect(uiBalance).toBeCloseTo(normalizedAPI, 2);
  }
  console.log("Account balances match between API and UI.");

  await billPayPage.navigateToBillPay();
  console.log("Navigated to Bill Pay page.");

  const customerAccounts: Account[] = await apiUtils.customerAccount();
  const initialAccount = customerAccounts.find(
    (acc) => acc.id === apiUtils.initialAccountId
  );

  if (!initialAccount || !apiUtils.initialAccountId) {
    throw new Error("Initial account not found for bill payment.");
  }

  await billPayPage.completeBillPayment(
    customerDetails.billPay!,
    apiUtils.initialAccountId,
    initialAccount.balance
  );

  await accountsPage.goToOverview();
  await expect(page.getByRole("heading", { name: "Accounts Overview" })).toBeVisible();

  const postBalance = await accountsPage.getBalance(apiUtils.initialAccountId);
  console.log(`Post-bill payment balance for account ${apiUtils.initialAccountId}: ${postBalance}`);

  expect(postBalance).toBeCloseTo(0, 2);

  const postBillPayAccounts = await apiUtils.customerAccount();
  console.log("Customer Accounts after bill payment:", postBillPayAccounts);
});
