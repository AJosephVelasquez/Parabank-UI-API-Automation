import { chromium, firefox, webkit, BrowserType } from "@playwright/test";

type BrowserName = "chromium" | "firefox" | "webkit";

export async function registerAndFetchCustomerId(
  browserName: BrowserName = "chromium"
): Promise<{ customerId: string; username: string; password: string }> {
  const uniqueUser = "dummy" + Math.random().toString(36).substring(2, 8);
  const password = uniqueUser;

  const browserTypeMap: Record<BrowserName, BrowserType> = {
    chromium,
    firefox,
    webkit,
  };

  const browserType = browserTypeMap[browserName];
  if (!browserType) {
    throw new Error(`Unsupported browser: ${browserName}`);
  }

  // This browser does NOT inherit baseURL, so use absolute URLs here.
  const browser = await browserType.launch({ headless: true });
  const page = await browser.newPage();

  await page.goto("https://parabank.parasoft.com/parabank/register.htm");

  await page.fill('input[name="customer.firstName"]', "Mang");
  await page.fill('input[name="customer.lastName"]', "Juan");
  await page.fill('input[name="customer.address.street"]', "123 Purok 3");
  await page.fill('input[name="customer.address.city"]', "Malate");
  await page.fill('input[name="customer.address.state"]', "Metro Manila");
  await page.fill('input[name="customer.address.zipCode"]', "12345");
  await page.fill('input[name="customer.phoneNumber"]', "1234567890");
  await page.fill('input[name="customer.ssn"]', "9999");

  await page.fill('input[name="customer.username"]', uniqueUser);
  await page.fill('input[name="customer.password"]', password);
  await page.fill('input[name="repeatedPassword"]', password);

  await page.click('input[value="Register"]');

  const [response] = await Promise.all([
    page.waitForResponse(
      (resp) =>
        resp.url().includes("/services_proxy/bank/customers/") &&
        resp.url().endsWith("/accounts") &&
        resp.status() === 200
    ),
    page.click('a[href*="overview.htm"]'),
  ]);

  const json = (await response.json()) as Array<{ customerId?: string }>;
  const customerId = Array.isArray(json) && json.length > 0 && json[0]?.customerId
    ? json[0].customerId!
    : (() => {
        throw new Error("Unexpected response structure: customerId not found in response JSON");
      })();

  await browser.close();

  console.log(`[${browserName}] Registered new user (headless):`, uniqueUser, "customerId:", customerId);
  return { customerId, username: uniqueUser, password };
}
