/**
 * End-to-End verification suite for RecordVault Kenya frontend.
 *
 * Run against a running RecordVault container or Vite dev server:
 *   E2E_BASE_URL=http://localhost:8080 E2E_USERNAME=admin E2E_PASSWORD=... node e2e/recordvault.spec.mjs
 *
 * Without E2E_USERNAME/E2E_PASSWORD, verifies unauthenticated redirect, runtime branding,
 * theme toggle, mobile viewport overflow, and Nginx Django-route blocking.
 */

import assert from 'node:assert/strict';

const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:8088';
const username = process.env.E2E_USERNAME || '';
const password = process.env.E2E_PASSWORD || '';

const { chromium } = await import('playwright');

const browser = await chromium.launch({
  headless: true,
  channel: process.env.E2E_CHANNEL || 'msedge',
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
});
const page = await context.newPage();

const consoleErrors = [];
page.on('pageerror', (err) => consoleErrors.push(err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});

try {
  // 1. Verify raw Django/Paperless admin routes are blocked with 404
  for (const blocked of ['/admin/', '/accounts/login/', '/api/schema/']) {
    const res = await page.request.get(`${baseUrl}${blocked}`);
    assert.equal(res.status(), 404, `${blocked} must return 404`);
  }

  // 2. Verify unauthenticated redirect to /login and runtime branding
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForURL('**/login');
  const heading = await page.locator('h1').textContent();
  assert.ok(heading && heading.includes('Sign in to'), `Unexpected heading: ${heading}`);

  // 3. Verify theme toggle switches data-theme
  const html = page.locator('html');
  const initialTheme = await html.getAttribute('data-theme');
  await page.getByRole('button', { name: /Switch to (light|dark) mode/i }).click();
  const toggledTheme = await html.getAttribute('data-theme');
  assert.notEqual(toggledTheme, initialTheme, 'Theme toggle must change data-theme');

  // 4. Mobile viewport overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  assert.equal(hasOverflow, false, 'Mobile login view must not overflow horizontally');
  await page.setViewportSize({ width: 1280, height: 800 });

  if (username && password) {
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: /Sign in to archive/i }).click();
    await page.waitForURL(`${baseUrl}/`);

    // Search + latency indicator
    await page.getByRole('searchbox').waitFor();
    const statusText = await page.locator('[aria-live="polite"]').first().textContent();
    assert.ok(statusText && /results?|Querying/i.test(statusText));

    // Navigate across all Phase 1-3 workspaces
    for (const navLabel of ['Recent', 'Upload', 'Manage', 'Administration']) {
      await page.getByRole('link', { name: navLabel }).first().click();
      await page.locator('h1').waitFor();
    }

    // Check Administration -> System Status renders without Paperless wording
    await page.getByRole('tab', { name: 'System Status' }).click();
    await page.getByText('Archive Storage').waitFor();
    const bodyText = await page.locator('body').innerText();
    assert.equal(
      /paperless/i.test(bodyText),
      false,
      'Rendered UI must never expose Paperless-ngx branding',
    );
  }

  assert.deepEqual(consoleErrors, [], `Unexpected console/page errors: ${consoleErrors.join('; ')}`);
  console.log('E2E verification passed cleanly.');
} finally {
  await browser.close();
}
