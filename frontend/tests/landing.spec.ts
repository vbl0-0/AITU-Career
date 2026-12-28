import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chooseLanguage, languageSelect } from './select';

const dictionaries = Object.fromEntries(['ru', 'kk', 'en'].map(language => [language,
  JSON.parse(readFileSync(resolve(`src/i18n/locales/${language}/translation.json`), 'utf8')) as Record<string, string>,
]));

const open = async (page: Page, signedIn = false) => {
  await page.route('**/api/auth/refresh', route => signedIn
    ? route.fulfill({ json: { access_token: 'browser-test-token', user: { id: 99, name: 'Landing Tester', email: 'test@example.invalid', role: 'graduate' } } })
    : route.fulfill({ status: 401, json: { detail: 'errors.signIn' } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
};
const hrefs = (page: Page) => page.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));

test('guests are sent to sign-in and registration', async ({ page }) => {
  await open(page);
  expect(await hrefs(page)).toEqual(['/', '#how', '/login', '/register', '#how', '/register', '/']);
});

test('signed-in users are sent to their pages', async ({ page }) => {
  await open(page, true);
  expect(await hrefs(page)).toEqual(['/', '#how', '/dashboard', '/dashboard', '#how', '/jobs', '/']);
});

for (const language of ['kk', 'ru', 'en']) test(`phone visitors can switch to ${language} and every width fits`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(languageSelect(page)).toBeInViewport();
  await chooseLanguage(page, language);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(dictionaries[language]['landing.skills']);
  for (const signedIn of [false, true]) {
    if (signedIn) await open(page, true);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(languageSelect(page)).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `overflow at ${width}px, signed in: ${signedIn}`).toBeLessThanOrEqual(width);
    }
  }
});
