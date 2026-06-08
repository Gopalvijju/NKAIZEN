import { test, expect } from '@playwright/test';

test.describe('HR North Star Flow', () => {
  test('should navigate through the recruitment and enrollment journey', async ({ page }) => {
    // 1. Login
    await page.goto('/login');
    // Using the 'identifier' field which accepts email
    await page.fill('input[formControlName="identifier"]', 'admin@nkaizen.com');
    await page.fill('input[formControlName="password"]', 'Admin@123');
    await page.click('button.login-btn');
    
    // 2. Handle Welcome Screen (HomeComponent)
    // Wait for the welcome container
    await expect(page.locator('.welcome-container')).toBeVisible({ timeout: 10000 });
    
    // Select Division and City
    await page.selectOption('select:near(label:text("Business Unit"))', 'Non-IT');
    await page.selectOption('select:near(label:text("Branch Location"))', 'Mumbai');
    
    await page.click('button.proceed-btn');

    // 3. Should reach reminders/dashboard
    await expect(page).toHaveURL(/.*reminders|dashboard/);

    // 4. Dismiss the reminders overlay blocking the UI
    const skipButton = page.getByRole('button', { name: 'Skip to Dashboard' });
    await skipButton.waitFor({ state: 'visible' }).catch(() => {
        // Fallback in case the overlay doesn't appear or has different text
        console.log('Skip button not found, checking if overlay exists');
    });
    if (await skipButton.isVisible()) {
        await skipButton.click();
    }

    // 5. Click the target sidebar navigation link safely
    // Since the <a> tags lack href, they don't have the 'link' role.
    await page.getByText('HR & Workforce', { exact: true }).click();
    await expect(page).toHaveURL(/.*hr/);

    // 6. Recruitment Flow / Workforce Check
    // Verify we are on the Workforce Management page
    await expect(page.getByRole('heading', { name: 'Workforce Management' })).toBeVisible({ timeout: 15000 });
    
    // Check that the employee list or add button is present
    await expect(page.getByRole('button', { name: 'Add Employee' })).toBeVisible();
  });
});
