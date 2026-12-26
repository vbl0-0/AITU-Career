import { test, expect, type Locator, type Page } from '@playwright/test';

const job = {
  id: 987654, title: 'Card navigation fixture', company: 'Fixture Company', location: 'Astana',
  description: 'A vacancy used only by browser regression tests.', role: 'Backend Developer',
  experience_level: 'Junior', employment_type: 'Full-time', salary_min: null, salary_max: null,
  currency: 'KZT', score: 75, is_active: true, is_demo: false, source: 'hh',
  source_url: 'https://example.invalid/vacancy/card-navigation',
  skills: [{ name: 'Python', required: true, level: 2 }],
};
const details = new RegExp(`/jobs/${job.id}$`);

async function fixtures(page: Page) {
  const state = { saved: true, changes: [] as string[], unexpected: [] as string[] };
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname, method = route.request().method();
    const vacancy = { ...job, saved: state.saved };
    if (path === '/api/auth/refresh') return route.fulfill({ json: {
      access_token: 'browser-test-token', user: { id: 999, name: 'Card Tester', email: 'card@example.invalid', role: 'graduate' },
    } });
    if (path === '/api/catalog/career-roles') return route.fulfill({ json: [] });
    if (path === '/api/jobs') return route.fulfill({ json: { items: [vacancy], total: 1 } });
    if (path === '/api/saved-jobs') return route.fulfill({ json: state.saved ? [vacancy] : [] });
    if (path === `/api/saved-jobs/${job.id}`) {
      state.changes.push(method); state.saved = method === 'POST';
      return state.saved ? route.fulfill({ status: 201, json: { saved: true, job_id: job.id } }) : route.fulfill({ status: 204 });
    }
    if (path === `/api/jobs/${job.id}`) return route.fulfill({ json: vacancy });
    if (path === `/api/jobs/${job.id}/match`) return route.fulfill({ json: { id: 42, score: null, matched: [], partial: [], missing: [], recommendations: [] } });
    state.unexpected.push(path);
    return route.fulfill({ status: 500, json: { detail: 'Unexpected test request' } });
  });
  return state;
}

// The title link covers the card text, so click the coordinates rather than the text element itself.
async function clickCenter(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

for (const width of [1440, 390]) for (const path of ['/jobs', '/saved']) {
  test(`whole card and its keyboard link open the vacancy from ${path} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const state = await fixtures(page);
    const card = page.locator('.job-card');
    for (const area of ['.company-name', '.tag', '.score', null]) {
      await page.goto(path);
      await expect(card).toBeVisible();
      if (area) await clickCenter(page, card.locator(area));
      else await card.click({ position: { x: 4, y: 4 } });
      await expect(page).toHaveURL(details);
      await expect(page.getByRole('heading', { level: 1, name: job.title, exact: true })).toBeVisible();
    }

    await page.goto(path);
    // One link per vacancy: no duplicate stop for keyboard and screen reader users.
    await expect(card.locator(`a[href="/jobs/${job.id}"]`)).toHaveCount(1);
    const title = card.getByRole('link', { name: job.title, exact: true });
    await page.keyboard.press('Tab');
    await title.focus();
    expect(await title.evaluate(link => getComputedStyle(link, '::after').outlineStyle)).toBe('solid');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(details);
    expect(state.unexpected).toEqual([]);
  });

  test(`save button and source link do not open the vacancy from ${path} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const state = await fixtures(page);
    await page.context().route(job.source_url, route => route.fulfill({ contentType: 'text/html', body: '<title>Original vacancy</title>' }));
    await page.goto(path);
    const card = page.locator('.job-card');
    const popupReady = page.waitForEvent('popup');
    await card.locator(`a[href="${job.source_url}"]`).click();
    const popup = await popupReady;
    await expect(popup).toHaveURL(job.source_url);
    await popup.close();

    const save = card.locator('.save-job-control button');
    await expect(save).toHaveClass(/selected/);
    await save.click();
    if (path === '/saved') await expect(card).toHaveCount(0);
    else {
      await expect(save).not.toHaveClass(/selected/);
      await save.click();
      await expect(save).toHaveClass(/selected/);
    }
    expect(state.changes).toEqual(path === '/saved' ? ['DELETE'] : ['DELETE', 'POST']);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    expect(state.unexpected).toEqual([]);
  });
}
