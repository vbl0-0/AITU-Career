import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

/** Opens the header account menu (tablet and desktop widths) and returns its panel. */
export async function openProfileMenu(page: Page, language = 'ru') {
  const text = JSON.parse(readFileSync(resolve(`src/i18n/locales/${language}/translation.json`), 'utf8')) as Record<string, string>;
  const button = page.getByRole('button', { name: text['nav.profileMenu'], exact: true });
  await button.click();
  return page.locator(`[id="${await button.getAttribute('aria-controls')}"]`);
}
