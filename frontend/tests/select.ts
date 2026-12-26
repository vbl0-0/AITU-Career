import type { Locator, Page } from '@playwright/test';

export const languageNames: Record<string, string> = { kk: 'Қазақша', ru: 'Русский', en: 'English' };

/** Opens a Select through its combobox trigger and picks an option by its visible label. */
export async function chooseOption(trigger: Locator, label: string) {
  await trigger.click();
  await trigger.page().getByRole('option', { name: label, exact: true }).click();
}
export const languageSelect = (scope: Page | Locator) => scope.locator('.language-switcher').getByRole('combobox');
export const chooseLanguage = (scope: Page | Locator, language: string) => chooseOption(languageSelect(scope), languageNames[language]);
