import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chooseLanguage, languageSelect } from './select';
import { openProfileMenu } from './navigation';

const dictionaries = Object.fromEntries(['ru', 'kk', 'en'].map(language => [language,
  JSON.parse(readFileSync(resolve(`src/i18n/locales/${language}/translation.json`), 'utf8')) as Record<string, string>,
]));
const text = dictionaries.ru;

async function signedIn(page: Page, role: 'admin' | 'graduate' = 'graduate') {
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/auth/refresh', route => route.fulfill({ json: {
    access_token: 'browser-test-token', user: { id: 99, name: 'Shell Tester With A Rather Long Name', email: 'test@example.invalid', role },
  } }));
}

test('header and profile menu link only to available pages', async ({ page }) => {
  await signedIn(page);
  await page.goto('/saved');
  const header = page.getByRole('banner');
  const hrefs = () => header.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(await hrefs()).toEqual(['/', '/dashboard', '/jobs', '/saved', '/recommendations']);
  await expect(header.getByRole('link', { name: text['nav.saved'], exact: true })).toHaveAttribute('aria-current', 'page');
  await openProfileMenu(page);
  expect((await hrefs()).slice(5)).toEqual(['/profile', '/skills', '/projects', '/certificates', '/experience', '/recommendations']);
});

test('profile menu works from the keyboard and closes when it loses focus', async ({ page }) => {
  await signedIn(page);
  await page.goto('/saved');
  const button = page.getByRole('button', { name: text['nav.profileMenu'], exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: text['common.profile'], exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Shift+Tab');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await (await openProfileMenu(page)).getByRole('link', { name: text['common.skills'], exact: true }).click();
  await expect(page).toHaveURL(/\/skills$/);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('profile menu switches the theme and the logo, and signs out', async ({ page }) => {
  await signedIn(page);
  let signedOut = false;
  await page.route('**/api/auth/logout', route => { signedOut = true; return route.fulfill({ json: {} }); });
  await page.goto('/saved');
  const logo = page.getByRole('banner').locator('.brand img');
  await expect(logo).toHaveAttribute('src', '/aitu-logo.png');
  expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const menu = await openProfileMenu(page);
  await menu.getByRole('button', { name: text['theme.dark'] }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(logo).toHaveAttribute('src', '/aitu-logo-light.png');
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await menu.getByRole('button', { name: text['nav.logout'] }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(signedOut).toBe(true);
});

test('skip link moves focus to the content', async ({ page }) => {
  await signedIn(page);
  await page.goto('/saved');
  await expect(page.getByRole('banner')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: text['nav.skip'] })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('phone menu offers theme and sign-out, and keeps the logo link named', async ({ page }) => {
  await signedIn(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/saved');
  await expect(page.getByRole('banner').getByRole('link', { name: /AITU Career/ })).toBeVisible();
  await expect(page.getByRole('button', { name: text['nav.profileMenu'] })).toBeHidden();
  const opener = page.getByRole('button', { name: text['nav.openMenu'] });
  await opener.click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByRole('button', { name: text['theme.dark'] })).toBeVisible();
  await expect(drawer.getByRole('button', { name: text['nav.logout'] })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();
});

for (const language of ['kk', 'ru', 'en']) test(`header fits every width in ${language}`, async ({ page }) => {
  await signedIn(page, 'admin');
  await page.goto('/saved');
  await chooseLanguage(page, language);
  await expect(page.getByRole('heading', { name: dictionaries[language]['jobs.savedTitle'], exact: true })).toBeVisible();
  for (const width of [1536, 1440, 1280, 1279, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(languageSelect(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `page overflow at ${width}px`).toBeLessThanOrEqual(width);
    const overlaps = await page.getByRole('banner').locator('> div').evaluate(bar => {
      const boxes = [...bar.children].map(child => child.getBoundingClientRect()).filter(box => box.width);
      return boxes.some((box, index) => index > 0 && box.left < boxes[index - 1].right - 1) || bar.scrollWidth > bar.clientWidth;
    });
    expect(overlaps, `header overlap at ${width}px`).toBe(false);
  }
});
