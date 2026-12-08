import { expect, test } from '@playwright/test';

test('shows the hero, the Studio CTA, and the cart link', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', {
      name: /find your signature chair, desk, monitor, or lamp/i,
    }),
  ).toBeVisible();
  await expect(page.locator('.hero-headline')).toContainText('Find Your');
  await expect(page.locator('.hero-headline')).toContainText('Signature');

  await expect(page.getByRole('link', { name: /try our monis studio/i })).toHaveAttribute(
    'href',
    '/studio',
  );
  await expect(page.getByRole('link', { name: 'Cart' })).toHaveAttribute('href', '/studio/cart');
});

test('opens the external catalog links in a new tab', async ({ page }) => {
  await page.goto('/');

  const externalLinks = [
    { name: 'Catalog', href: 'https://www.monis.rent/' },
    { name: 'Delivery', href: 'https://www.monis.rent/delivery-fee' },
    { name: 'About', href: 'https://www.monis.rent/mission' },
    { name: 'Browse the legacy catalog', href: 'https://www.monis.rent/products' },
  ];

  for (const { name, href } of externalLinks) {
    const link = page.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
  }
});
