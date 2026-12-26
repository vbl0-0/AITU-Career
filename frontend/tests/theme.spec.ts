import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chooseLanguage } from './select';

const text = Object.fromEntries(['ru', 'kk', 'en'].map(language => [language,
  JSON.parse(readFileSync(resolve(`src/i18n/locales/${language}/translation.json`), 'utf8')) as Record<string, string>,
]));
const guest = (page: Page) => page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { detail: 'errors.signIn' } }));
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

test('theme switches from the keyboard, survives a reload and is set before the app starts', async ({ page }) => {
  await guest(page);
  await page.goto('/login');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/dark/);
  const light = await background(page);

  await page.getByRole('button', { name: text.ru['theme.dark'] }).focus();
  await page.keyboard.press('Enter');
  await expect(html).toHaveClass(/dark/);
  expect(await background(page)).not.toBe(light);
  const toLight = page.getByRole('button', { name: text.ru['theme.light'] });
  await expect(toLight).toBeFocused();

  // Without the app bundle only the inline script in index.html can restore the theme.
  await page.route(/\/(src\/main\.tsx|assets\/index-.*\.js)/, route => route.abort());
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await page.unroute(/\/(src\/main\.tsx|assets\/index-.*\.js)/);

  await page.reload();
  await toLight.focus();
  await page.keyboard.press('Space');
  await expect(html).not.toHaveClass(/dark/);
  expect(await background(page)).toBe(light);
  await page.reload();
  await expect(html).not.toHaveClass(/dark/);
});

test('theme toggle is labelled in every interface language', async ({ page }) => {
  await guest(page);
  await page.goto('/login');
  for (const language of ['kk', 'en', 'ru']) {
    await chooseLanguage(page, language);
    await page.getByRole('button', { name: text[language]['theme.dark'], exact: true }).click();
    await page.getByRole('button', { name: text[language]['theme.light'], exact: true }).click();
  }
});

test('theme change reaches other open tabs', async ({ page, context }) => {
  await guest(page);
  const other = await context.newPage();
  await guest(other);
  await page.goto('/login');
  await other.goto('/login');
  await page.getByRole('button', { name: text.ru['theme.dark'] }).click();
  await expect(other.locator('html')).toHaveClass(/dark/);
  await expect(other.getByRole('button', { name: text.ru['theme.light'] })).toBeVisible();
});
