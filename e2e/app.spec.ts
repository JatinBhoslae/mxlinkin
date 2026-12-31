import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin');
  });

  test('should display login page', async ({ page }) => {
    await expect(page).toHaveTitle(/MXLinkin/i);
    
    // Check for login form elements
    const emailInput = page.locator('input[type="email"]').first();
    const passwordInput = page.locator('input[type="password"]').first();
    
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
  });

  test('should show validation errors for empty form', async ({ page }) => {
    const submitButton = page.locator('button[type="submit"]').first();
    await submitButton.click();
    
    await expect(page.locator('input[type="email"]:invalid')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/signin/);
  });

  test('should navigate to sign up page', async ({ page }) => {
    await page.getByRole('link', { name: 'Join now' }).click();
    await expect(page).toHaveURL(/\/onboarding/);
  });

  test('should have OAuth provider buttons', async ({ page }) => {
    // Look for Google, Microsoft, Apple sign-in buttons
    const googleButton = page.getByText(/google/i).first();
    const microsoftButton = page.getByText(/microsoft/i).first();
    
    // At least one OAuth provider should be available
    const hasOAuth = (await googleButton.isVisible()) || (await microsoftButton.isVisible());
    expect(hasOAuth).toBeTruthy();
  });
});

test.describe('Navigation', () => {
  test('should have main navigation menu', async ({ page }) => {
    await page.goto('/');
    
    // Check for common navigation items
    const nav = page.locator('nav').first();
    await expect(nav).toBeVisible();
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    
    // Check if page loads on mobile
    await expect(page).toHaveTitle(/MXLinkin/i);
    await expect(page).toHaveURL(/\/feed/);
  });
});

test.describe('Feed Page', () => {
  test('should display the sign-in gate to a signed-out reader', async ({ page }) => {
    await page.goto('/feed');
    
    await expect(page.getByRole('link', { name: 'Sign in to see your feed' })).toBeVisible();
  });
});

test.describe('Profile Page', () => {
  test('should handle profile route', async ({ page }) => {
    await page.goto('/profile/edit');
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});

test.describe('Accessibility', () => {
  test('should have proper heading structure', async ({ page }) => {
    await page.goto('/auth/signin');
    
    const h1 = page.locator('h1').first();
    const hasH1 = await h1.count() > 0;
    
    // Every page should have at least one h1
    expect(hasH1).toBeTruthy();
  });

  test('should have accessible form labels', async ({ page }) => {
    await page.goto('/auth/signin');
    
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  });
});

test.describe('Performance', () => {
  test('should load homepage within acceptable time', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/feed/);
    const startTime = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/feed/);
    const loadTime = Date.now() - startTime;
    
    // Page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });
});

test.describe('Error Handling', () => {
  test('should handle 404 pages gracefully', async ({ page }) => {
    const response = await page.goto('/this-page-does-not-exist-404');
    
    expect(response?.status()).toBe(404);
  });
});
