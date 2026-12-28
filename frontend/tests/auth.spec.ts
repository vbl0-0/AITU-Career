import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chooseLanguage } from './select';

const dictionaries = Object.fromEntries(['ru', 'kk', 'en'].map(language => [language,
  JSON.parse(readFileSync(resolve(`src/i18n/locales/${language}/translation.json`), 'utf8')) as Record<string, string>,
]));
const text = dictionaries.ru;
const session = { access_token: 'browser-test-token', user: { id: 99, name: 'Auth Tester', email: 'test@example.invalid', role: 'graduate' } };
const password = 'Test-only-password-42!';

/** Mocks a guest session and records every sign-in or registration request body. */
async function guest(page: Page, reply: { status?: number; json: unknown } = { json: session }) {
  const requests: { path: string; body: unknown }[] = [];
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { detail: 'errors.signIn' } }));
  await page.route(/\/api\/auth\/(login|register)$/, route => {
    requests.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() });
    return route.fulfill(reply);
  });
  return requests;
}

for (const language of ['kk', 'ru', 'en']) test(`sign-in and registration send only the accepted fields in ${language}`, async ({ page }) => {
  const requests = await guest(page, { status: 401, json: { detail: 'errors.credentials' } });
  const t = dictionaries[language];
  await page.goto('/login');
  await chooseLanguage(page, language);
  await page.getByLabel(t['common.email'], { exact: true }).fill('test@example.invalid');
  await page.getByLabel(t['auth.password'], { exact: true }).fill(password);
  await page.getByRole('button', { name: t['auth.login'], exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(t['errors.credentials']);

  await page.getByRole('link', { name: t['auth.signUp'], exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: t['auth.createTitle'] })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByLabel(t['common.fullName'], { exact: true }).fill('Auth Tester');
  await page.getByLabel(t['common.email'], { exact: true }).fill('new@example.invalid');
  await page.getByLabel(t['auth.password'], { exact: true }).fill(password);
  await page.getByRole('button', { name: t['auth.register'], exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(requests).toEqual([
    { path: '/api/auth/login', body: { email: 'test@example.invalid', password } },
    { path: '/api/auth/register', body: { name: 'Auth Tester', email: 'new@example.invalid', password } },
  ]);
});

test('forms contain only supported fields and links', async ({ page }) => {
  await guest(page);
  for (const [path, fields, other] of [['/login', ['email', 'password'], '/register'], ['/register', ['name', 'email', 'password'], '/login']] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.locator('form [name]').evaluateAll(inputs => inputs.map(input => input.getAttribute('name')))).toEqual(fields);
    expect(await page.getByRole('main').getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(['/', other]);
  }
});

test('sign-in returns to the requested page', async ({ page }) => {
  await guest(page);
  await page.goto('/saved');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel(text['common.email'], { exact: true }).fill('test@example.invalid');
  await page.getByLabel(text['auth.password'], { exact: true }).fill(password);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: text['jobs.savedTitle'] })).toBeVisible();
  await expect(page).toHaveURL(/\/saved$/);
});

test('illustration plays once and stops on the result', async ({ page }) => {
  await guest(page);
  await page.goto('/login');
  const showcase = page.getByTestId('match-showcase');
  await expect(showcase).toHaveAttribute('data-step', '0');
  await expect(showcase).toHaveAttribute('data-step', '2');
  // Longer than a full run: a loop would have restarted by now.
  const steps = await showcase.evaluate(element => new Promise<string[]>(done => {
    const seen: string[] = [];
    new MutationObserver(() => seen.push(element.getAttribute('data-step')!)).observe(element, { attributes: true });
    setTimeout(() => done(seen), 4000);
  }));
  expect(steps).toEqual([]);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('reduced motion shows the result at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await guest(page);
  await page.addInitScript(() => {
    const seen: string[] = []; (window as unknown as { seen: string[] }).seen = seen;
    new MutationObserver(() => { const step = document.querySelector('[data-testid="match-showcase"]')?.getAttribute('data-step'); if (step && seen.at(-1) !== step) seen.push(step); })
      .observe(document, { subtree: true, childList: true, attributes: true });
  });
  await page.goto('/login');
  await expect(page.getByTestId('match-showcase')).toHaveAttribute('data-step', '2');
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['2']);
});

for (const language of ['kk', 'ru', 'en']) test(`sign-in pages fit every width in ${language}`, async ({ page }) => {
  await guest(page);
  for (const path of ['/login', '/register']) {
    await page.goto(path);
    await chooseLanguage(page, language);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `overflow on ${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});
