import { expect, test } from '@playwright/test';

test.describe('hero motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('cycles the headline without reduced motion', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024', 'runs once');

    await page.goto('/');
    const words = page.locator('.hero-slot .hero-word');

    await expect(words).toHaveCount(1);
    await expect(words.first()).toHaveText('Chair');

    await expect(words.last()).toHaveText('Desk', { timeout: 10_000 });
    await expect(words).toHaveCount(1);
  });
});
