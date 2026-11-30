import { chromium } from 'playwright';

const baseUrl = (process.env.BASE_URL || 'https://black-lotus-noir.onrender.com').replace(/\/$/, '');
const browser = await chromium.launch({ headless: true });
const failures = [];
const results = [];

try {
  for (const viewport of [
    { name: 'desktop', width: 1440, height: 1000 },
    { name: 'mobile', width: 390, height: 844 }
  ]) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
    page.on('pageerror', error => failures.push(viewport.name + ' page error: ' + error.message));
    const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!response?.ok()) failures.push(viewport.name + ' homepage did not return HTTP 200');
    await page.getByText('BLACK LOTUS', { exact: false }).first().waitFor({ timeout: 30000 });
    await page.locator('input[placeholder*="Type your question"]').waitFor({ timeout: 30000 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      page: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight
    }));
    if (dimensions.page > dimensions.viewport + 12) {
      failures.push(viewport.name + ' horizontal overflow: ' + dimensions.page + 'px > ' + dimensions.viewport + 'px');
    }
    await page.screenshot({ path: 'noir-' + viewport.name + '.png', fullPage: true });
    results.push({ viewport: viewport.name, dimensions });
    await page.close();
  }
} finally {
  await browser.close();
}

for (const result of results) console.log('PASS:', JSON.stringify(result));
if (failures.length) {
  for (const failure of failures) console.error('FAIL:', failure);
  process.exitCode = 1;
} else {
  console.log('BLACK LOTUS desktop/mobile browser smoke passed.');
}
