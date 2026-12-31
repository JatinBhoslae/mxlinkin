import { test as base, expect } from '@playwright/test';

// Extend base test with custom fixtures (simplified, without database)
export const test = base.extend({
  // Authenticated page fixture - for future implementation
  // authenticatedPage would require proper session management
});

export { expect };

// Helper functions for tests
export async function loginAsUser(page: any, email: string, password: string) {
  await page.goto('/');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForNavigation();
}

// Database operations would be done via API calls in real E2E tests
export async function createTestPostViaAPI(
  request: any,
  token: string,
  content: string
) {
  const response = await request.post('/api/posts', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    data: {
      content,
      visibility: 'PUBLIC',
    },
  });

  return response.json();
}

export async function cleanupTestUserViaAPI(request: any, userId: string, token: string) {
  // This would call an admin endpoint to delete test data
  await request.delete(`/api/admin/users/${userId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
}
