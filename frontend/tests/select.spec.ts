import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const text = JSON.parse(readFileSync(resolve('src/i18n/locales/ru/translation.json'), 'utf8')) as Record<string, string>;
const skills = ['Python', 'FastAPI', 'React', 'TypeScript', 'Docker', 'PostgreSQL', 'Kubernetes', 'Figma', 'Git', 'Linux']
  .map((name, index) => ({ id: index + 1, name, category: 'Tools' }));

async function signedIn(page: Page, role: 'admin' | 'graduate') {
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.route('**/api/auth/refresh', route => route.fulfill({ json: {
    access_token: 'browser-test-token', user: { id: 99, name: 'Select Tester', email: 'test@example.invalid', role },
  } }));
  await page.route('**/api/admin/statistics', route => route.fulfill({ json: { users: 1, jobs: 0, skills: 0, matches: 0 } }));
  await page.route('**/api/catalog/*', route => route.fulfill({ json: route.request().url().endsWith('/skills') ? skills
    : [{ id: 1, name: 'Backend Developer' }, { id: 2, name: 'Data Analyst' }] }));
}

for (const theme of ['light', 'dark']) test(`select works from the keyboard inside a dialog in the ${theme} theme`, async ({ page }) => {
  await page.addInitScript(value => localStorage.setItem('aitu-career.theme', value), theme);
  await signedIn(page, 'admin');
  await page.goto('/admin');
  await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark)/);
  await page.getByRole('button', { name: text['admin.hhTitle'], exact: true }).click();
  const dialog = page.getByRole('dialog');
  const role = dialog.getByRole('combobox', { name: text['admin.careerRole'], exact: true });
  const list = page.getByRole('listbox');

  await role.focus();
  await page.keyboard.press('ArrowDown');
  await expect(list).toBeVisible();
  await expect(role).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('End');
  const last = page.getByRole('option', { name: 'Data Analyst', exact: true });
  await expect(role).toHaveAttribute('aria-activedescendant', (await last.getAttribute('id'))!);
  // The list is above the dialog, not behind it or cut off by its edge.
  expect(await last.evaluate(option => {
    const box = option.getBoundingClientRect();
    return option.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  })).toBe(true);
  await page.keyboard.press('Enter');
  await expect(list).toHaveCount(0);
  await expect(role).toBeFocused();
  await expect(role).toHaveText('Data Analyst');

  await page.keyboard.press('Space');
  await expect(page.getByRole('option', { name: 'Data Analyst', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(role).toHaveText('Data Analyst');

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(list).toHaveCount(0);
  await expect(dialog.getByRole('combobox', { name: text['admin.jobCategory'], exact: true })).toBeFocused();
});

test('required select reports a missing choice next to the field and clears it after a choice', async ({ page }) => {
  await signedIn(page, 'admin');
  let requests = 0;
  await page.route('**/api/admin/jobs/import/hh', route => { requests++; return route.fulfill({ json: { created: 0, updated: 0, unchanged: 0, archived: 0, skipped: 0 } }); });
  await page.goto('/admin');
  await page.getByRole('button', { name: text['admin.hhTitle'], exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[name="text"]').fill('Python');
  await dialog.locator('button[type="submit"]').click();
  const role = dialog.getByRole('combobox', { name: text['admin.careerRole'], exact: true });
  await expect(role).toBeFocused();
  await expect(role).toHaveAttribute('aria-invalid', 'true');
  await expect(role).toHaveAccessibleDescription(text['validation.required']);
  expect(requests).toBe(0);
  await page.keyboard.type('b');
  await page.keyboard.press('Enter');
  await expect(role).toHaveText('Backend Developer');
  await expect(role).not.toHaveAttribute('aria-invalid');
  const category = dialog.getByRole('combobox', { name: text['admin.jobCategory'], exact: true });
  await category.click();
  await page.getByRole('option', { name: 'Backend Developer', exact: true }).click();
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.locator('.success')).toBeVisible();
  expect(requests).toBe(1);
});

test('long list can be searched and submits the chosen value', async ({ page }) => {
  await signedIn(page, 'graduate');
  let body: unknown;
  await page.route('**/api/skills', route => {
    if (route.request().method() === 'POST') body = route.request().postDataJSON();
    return route.fulfill({ json: [] });
  });
  await page.goto('/skills');
  await page.getByRole('button', { name: text['portfolio.add.skills'], exact: true }).click();
  const dialog = page.getByRole('dialog');
  const skill = dialog.getByRole('combobox', { name: text['common.skill'], exact: true });
  await skill.click();
  const search = page.getByRole('combobox', { name: text['common.search'], exact: true });
  await expect(search).toBeFocused();
  await search.fill('no such skill');
  await expect(page.getByRole('option')).toHaveCount(0);
  await expect(page.getByText(text['common.noResults'], { exact: true })).toBeVisible();
  await search.fill('type');
  await expect(page.getByRole('option')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(skill).toBeFocused();
  await expect(skill).toHaveText('TypeScript · Tools');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toHaveCount(0);
  expect(body).toMatchObject({ skill_id: 4, level: 2 });
});

test('vacancy filters react to the mouse and stay inside a phone screen', async ({ page }) => {
  await signedIn(page, 'graduate');
  const queries: string[] = [];
  await page.route('**/api/jobs?*', route => { queries.push(new URL(route.request().url()).searchParams.get('employment_type')!); return route.fulfill({ json: { items: [], total: 0 } }); });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/jobs');
  await expect(page.getByRole('combobox', { name: text['language.select'], exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: text['common.employment'], exact: true }).click();
  const box = (await page.getByRole('listbox').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await page.getByRole('option', { name: text['enum.internship'], exact: true }).click();
  await expect.poll(() => queries.at(-1)).toBe('Internship');
  await page.getByRole('combobox', { name: text['common.employment'], exact: true }).click();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
});
