import { test, expect, Page } from '@playwright/test';

// Test data setup
const testUser = {
  uin: 12345,
  itemId: 1001
};

const sampleItem = {
  itemNum: 10,
  availPeriod: 999999999,
  status: 1,
  itemType: 1,
  warehouse: 0,
  reason: 'E2E 测试创建'
};

// Helper functions for common operations
class InventoryPageHelper {
  constructor(private page: Page) {}

  async navigateToInventory() {
    await this.page.goto('/inventory');
    await this.page.waitForSelector('[data-testid="inventory-page"]', { timeout: 10000 });
  }

  async searchByUin(uin: number) {
    const searchInput = this.page.locator('[data-testid="search-uin"]');
    await searchInput.clear();
    await searchInput.fill(uin.toString());
    await this.page.locator('[data-testid="search-button"]').click();
    await this.page.waitForResponse(response =>
      response.url().includes('/api/inventory') && response.status() === 200
    );
  }

  async createItem(uin: number, itemData: typeof sampleItem) {
    await this.page.locator('[data-testid="create-item-button"]').click();
    await this.page.waitForSelector('[data-testid="create-item-dialog"]');

    // Fill form
    await this.page.locator('[data-testid="input-uin"]').fill(uin.toString());
    await this.page.locator('[data-testid="input-itemId"]').fill(itemData.itemType.toString());
    await this.page.locator('[data-testid="input-itemNum"]').fill(itemData.itemNum.toString());
    await this.page.locator('[data-testid="input-availPeriod"]').fill(itemData.availPeriod.toString());
    await this.page.locator('[data-testid="select-status"]').selectOption(itemData.status.toString());
    await this.page.locator('[data-testid="select-warehouse"]').selectOption(itemData.warehouse.toString());
    await this.page.locator('[data-testid="input-reason"]').fill(itemData.reason);

    // Submit and wait for response
    const responsePromise = this.page.waitForResponse(response =>
      response.url().includes('/api/inventory') && response.request().method() === 'POST'
    );
    await this.page.locator('[data-testid="submit-create"]').click();
    const response = await responsePromise;
    expect(response.status()).toBe(201);

    // Wait for dialog to close and table to refresh
    await this.page.waitForSelector('[data-testid="create-item-dialog"]', { state: 'hidden' });
    await this.page.waitForTimeout(1000); // Brief wait for table refresh
  }

  async updateItem(itemNum: number, delta: number, reason: string) {
    await this.page.locator('[data-testid="item-actions-menu"]').first().click();
    await this.page.locator('[data-testid="update-item-action"]').click();
    await this.page.waitForSelector('[data-testid="update-item-dialog"]');

    await this.page.locator('[data-testid="input-itemNumDelta"]').fill(delta.toString());
    await this.page.locator('[data-testid="input-reason"]').fill(reason);

    const responsePromise = this.page.waitForResponse(response =>
      response.url().includes('/api/inventory') && response.request().method() === 'PATCH'
    );
    await this.page.locator('[data-testid="submit-update"]').click();
    const response = await responsePromise;
    expect(response.status()).toBe(200);

    await this.page.waitForSelector('[data-testid="update-item-dialog"]', { state: 'hidden' });
    await this.page.waitForTimeout(1000);
  }

  async deleteItem(reason: string) {
    await this.page.locator('[data-testid="item-actions-menu"]').first().click();
    await this.page.locator('[data-testid="delete-item-action"]').click();
    await this.page.waitForSelector('[data-testid="delete-item-dialog"]');

    await this.page.locator('[data-testid="input-reason"]').fill(reason);
    await this.page.locator('[data-testid="confirm-delete"]').click();

    const responsePromise = this.page.waitForResponse(response =>
      response.url().includes('/api/inventory') && response.request().method() === 'DELETE'
    );
    await this.page.locator('[data-testid="final-confirm-delete"]').click();
    const response = await responsePromise;
    expect(response.status()).toBe(200);

    await this.page.waitForSelector('[data-testid="delete-item-dialog"]', { state: 'hidden' });
    await this.page.waitForTimeout(1000);
  }

  async verifyItemExists(uin: number, itemId: number) {
    await this.searchByUin(uin);
    const itemRow = this.page.locator(`[data-testid="item-row-${uin}-${itemId}"]`);
    await expect(itemRow).toBeVisible();
    return itemRow;
  }

  async verifyItemNotExists(uin: number, itemId: number) {
    await this.searchByUin(uin);
    const itemRow = this.page.locator(`[data-testid="item-row-${uin}-${itemId}"]`);
    await expect(itemRow).toBeHidden();
  }

  async verifyAuditLog(expectedCount: number) {
    await this.page.locator('[data-testid="audit-log-tab"]').click();
    await this.page.waitForSelector('[data-testid="audit-log-table"]');
    const auditRows = this.page.locator('[data-testid^="audit-row-"]');
    await expect(auditRows).toHaveCount(expectedCount);
  }
}

test.describe('Inventory Management E2E Tests', () => {
  let helper: InventoryPageHelper;

  test.beforeEach(async ({ page }) => {
    helper = new InventoryPageHelper(page);

    // Mock authentication - assume user is logged in as admin
    await page.addInitScript(() => {
      localStorage.setItem('auth_token', 'mock-admin-token');
      localStorage.setItem('user_role', 'admin');
    });

    await helper.navigateToInventory();
  });

  test('Scenario 1: Complete GM Workflow - Create, Update, Delete Item', async ({ page }) => {
    const startTime = Date.now();

    // Step 1: Create new item
    await helper.createItem(testUser.uin, sampleItem);

    // Verify item was created
    const itemRow = await helper.verifyItemExists(testUser.uin, testUser.itemId);
    await expect(itemRow.locator('[data-testid="item-num"]')).toHaveText(sampleItem.itemNum.toString());

    // Step 2: Update item quantity (+5)
    await helper.updateItem(sampleItem.itemNum, 5, 'E2E 测试增加数量');

    // Verify quantity increased
    await expect(itemRow.locator('[data-testid="item-num"]')).toHaveText('15');

    // Step 3: Update item quantity (-3)
    await helper.updateItem(15, -3, 'E2E 测试减少数量');

    // Verify quantity decreased
    await expect(itemRow.locator('[data-testid="item-num"]')).toHaveText('12');

    // Step 4: Delete item
    await helper.deleteItem('E2E 测试删除道具');

    // Verify item was deleted
    await helper.verifyItemNotExists(testUser.uin, testUser.itemId);

    // Step 5: Verify audit trail
    await helper.verifyAuditLog(4); // Create + 2 Updates + Delete

    // Performance check: P95 should be < 200ms per operation
    const totalTime = Date.now() - startTime;
    const avgTimePerOperation = totalTime / 4;
    expect(avgTimePerOperation).toBeLessThan(200);
  });

  test('Scenario 2: Input Validation and Error Handling', async ({ page }) => {
    // Navigate to create item dialog
    await page.locator('[data-testid="create-item-button"]').click();
    await page.waitForSelector('[data-testid="create-item-dialog"]');

    // Test empty UIN
    await page.locator('[data-testid="submit-create"]').click();
    await expect(page.locator('[data-testid="error-uin"]')).toContainText('UIN 必须为正整数');

    // Test negative item number
    await page.locator('[data-testid="input-uin"]').fill('12345');
    await page.locator('[data-testid="input-itemId"]').fill('1001');
    await page.locator('[data-testid="input-itemNum"]').fill('-1');
    await page.locator('[data-testid="submit-create"]').click();
    await expect(page.locator('[data-testid="error-itemNum"]')).toContainText('不能为负数');

    // Test invalid available period
    await page.locator('[data-testid="input-itemNum"]').fill('10');
    await page.locator('[data-testid="input-availPeriod"]').fill('-2');
    await page.locator('[data-testid="submit-create"]').click();
    await expect(page.locator('[data-testid="error-availPeriod"]')).toContainText('有效期限');

    // Cancel dialog
    await page.locator('[data-testid="cancel-create"]').click();
    await page.waitForSelector('[data-testid="create-item-dialog"]', { state: 'hidden' });
  });

  test('Scenario 3: Search and Filtering Functionality', async ({ page }) => {
    // Create test items first
    await helper.createItem(12345, { ...sampleItem, itemType: 1, status: 1 });
    await helper.createItem(12346, { ...sampleItem, itemType: 2, status: 0, itemNum: 5 });

    // Test UIN search
    await helper.searchByUin(12345);
    await expect(page.locator('[data-testid^="item-row-12345"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="item-row-12346"]')).toHaveCount(0);

    // Test item type filter
    await page.locator('[data-testid="filter-itemType"]').selectOption('1');
    await page.locator('[data-testid="apply-filters"]').click();
    await page.waitForResponse(response => response.url().includes('itemType=1'));

    // Test status filter
    await page.locator('[data-testid="filter-status"]').selectOption('1');
    await page.locator('[data-testid="apply-filters"]').click();
    await page.waitForResponse(response => response.url().includes('status=1'));

    // Test quantity range filter
    await page.locator('[data-testid="filter-itemNumMin"]').fill('8');
    await page.locator('[data-testid="filter-itemNumMax"]').fill('15');
    await page.locator('[data-testid="apply-filters"]').click();
    await page.waitForResponse(response =>
      response.url().includes('itemNumMin=8') && response.url().includes('itemNumMax=15')
    );

    // Clear all filters
    await page.locator('[data-testid="clear-filters"]').click();
    await expect(page.locator('[data-testid="filter-itemType"]')).toHaveValue('');
  });

  test('Scenario 4: Pagination and Sorting', async ({ page }) => {
    // Set items per page to 10
    await page.locator('[data-testid="items-per-page"]').selectOption('10');
    await page.waitForResponse(response => response.url().includes('limit=10'));

    // Test sorting by item number (ascending)
    await page.locator('[data-testid="sort-itemNum"]').click();
    await page.waitForResponse(response =>
      response.url().includes('sortBy=itemNum') && response.url().includes('sortOrder=asc')
    );

    // Test sorting by obtain time (descending)
    await page.locator('[data-testid="sort-obtainTime"]').click();
    await page.waitForResponse(response =>
      response.url().includes('sortBy=obtainTime') && response.url().includes('sortOrder=desc')
    );

    // Test pagination
    if (await page.locator('[data-testid="next-page"]').isVisible()) {
      await page.locator('[data-testid="next-page"]').click();
      await page.waitForResponse(response => response.url().includes('page=2'));

      await expect(page.locator('[data-testid="current-page"]')).toHaveText('2');

      // Go back to first page
      await page.locator('[data-testid="prev-page"]').click();
      await expect(page.locator('[data-testid="current-page"]')).toHaveText('1');
    }
  });

  test('Scenario 5: Delta Operations Edge Cases', async ({ page }) => {
    // Create item with initial quantity
    await helper.createItem(testUser.uin, { ...sampleItem, itemNum: 5 });

    // Test valid delta that results in 0
    await helper.updateItem(5, -5, 'E2E 测试减少至0');
    const itemRow = await helper.verifyItemExists(testUser.uin, testUser.itemId);
    await expect(itemRow.locator('[data-testid="item-num"]')).toHaveText('0');

    // Test invalid delta that would create negative quantity
    await page.locator('[data-testid="item-actions-menu"]').first().click();
    await page.locator('[data-testid="update-item-action"]').click();
    await page.waitForSelector('[data-testid="update-item-dialog"]');

    await page.locator('[data-testid="input-itemNumDelta"]').fill('-1');
    await page.locator('[data-testid="input-reason"]').fill('测试负数验证');
    await page.locator('[data-testid="submit-update"]').click();

    // Should show validation error
    await expect(page.locator('[data-testid="error-itemNumDelta"]')).toContainText('结果不能小于0');

    // Cancel dialog
    await page.locator('[data-testid="cancel-update"]').click();
    await page.waitForSelector('[data-testid="update-item-dialog"]', { state: 'hidden' });

    // Clean up
    await helper.deleteItem('E2E 测试清理');
  });

  test('Scenario 6: Performance Validation', async ({ page }) => {
    const operations = [];

    // Measure page load performance
    const pageLoadStart = Date.now();
    await helper.navigateToInventory();
    const pageLoadTime = Date.now() - pageLoadStart;
    operations.push({ operation: 'Page Load', time: pageLoadTime });

    // Measure search performance
    const searchStart = Date.now();
    await helper.searchByUin(testUser.uin);
    const searchTime = Date.now() - searchStart;
    operations.push({ operation: 'Search', time: searchTime });

    // Measure create performance
    const createStart = Date.now();
    await helper.createItem(testUser.uin, sampleItem);
    const createTime = Date.now() - createStart;
    operations.push({ operation: 'Create', time: createTime });

    // Measure update performance
    const updateStart = Date.now();
    await helper.updateItem(sampleItem.itemNum, 2, 'E2E 性能测试');
    const updateTime = Date.now() - updateStart;
    operations.push({ operation: 'Update', time: updateTime });

    // Measure delete performance
    const deleteStart = Date.now();
    await helper.deleteItem('E2E 性能测试删除');
    const deleteTime = Date.now() - deleteStart;
    operations.push({ operation: 'Delete', time: deleteTime });

    // Log performance results
    console.log('Performance Results:');
    operations.forEach(op => {
      console.log(`${op.operation}: ${op.time}ms`);
    });

    // Validate P95 performance (all operations should be < 200ms)
    const slowOperations = operations.filter(op => op.time >= 200);
    if (slowOperations.length > 0) {
      console.warn('Slow operations:', slowOperations);
    }

    // Allow up to 5% of operations to be slower (P95 rule)
    const maxSlowOperations = Math.ceil(operations.length * 0.05);
    expect(slowOperations.length).toBeLessThanOrEqual(maxSlowOperations);
  });

  test('Scenario 7: Audit Trail Verification', async ({ page }) => {
    // Create an item
    await helper.createItem(testUser.uin, sampleItem);

    // Navigate to audit log
    await page.locator('[data-testid="audit-log-tab"]').click();
    await page.waitForSelector('[data-testid="audit-log-table"]');

    // Verify CREATE audit entry
    const createAuditRow = page.locator('[data-testid^="audit-row-"]').first();
    await expect(createAuditRow.locator('[data-testid="audit-operation"]')).toHaveText('CREATE');
    await expect(createAuditRow.locator('[data-testid="audit-uin"]')).toHaveText(testUser.uin.toString());
    await expect(createAuditRow.locator('[data-testid="audit-itemId"]')).toHaveText(testUser.itemId.toString());
    await expect(createAuditRow.locator('[data-testid="audit-reason"]')).toHaveText(sampleItem.reason);

    // Verify audit ID exists
    const auditId = await createAuditRow.locator('[data-testid="audit-id"]').textContent();
    expect(auditId).toBeTruthy();
    expect(auditId?.length).toBeGreaterThan(10); // UUID should be longer than 10 chars

    // Switch back to inventory tab
    await page.locator('[data-testid="inventory-tab"]').click();
    await page.waitForSelector('[data-testid="inventory-table"]');

    // Update the item
    await helper.updateItem(sampleItem.itemNum, 3, 'E2E 审计日志测试');

    // Check audit log again
    await page.locator('[data-testid="audit-log-tab"]').click();
    await page.waitForSelector('[data-testid="audit-log-table"]');

    // Should now have 2 entries (CREATE + UPDATE)
    const auditRows = page.locator('[data-testid^="audit-row-"]');
    await expect(auditRows).toHaveCount(2);

    // Verify UPDATE audit entry
    const updateAuditRow = auditRows.first(); // Latest entry should be first
    await expect(updateAuditRow.locator('[data-testid="audit-operation"]')).toHaveText('UPDATE');
    await expect(updateAuditRow.locator('[data-testid="audit-reason"]')).toHaveText('E2E 审计日志测试');

    // Verify before/after states exist
    await updateAuditRow.locator('[data-testid="view-details"]').click();
    await page.waitForSelector('[data-testid="audit-details-dialog"]');

    await expect(page.locator('[data-testid="before-state"]')).toContainText('itemNum');
    await expect(page.locator('[data-testid="after-state"]')).toContainText('itemNum');
    await expect(page.locator('[data-testid="rollback-sql"]')).toContainText('UPDATE item SET');

    await page.locator('[data-testid="close-details"]').click();
    await page.waitForSelector('[data-testid="audit-details-dialog"]', { state: 'hidden' });

    // Clean up
    await page.locator('[data-testid="inventory-tab"]').click();
    await helper.deleteItem('E2E 审计日志清理');
  });

  test('Responsive Design and Mobile Compatibility', async ({ page }) => {
    // Test desktop layout
    await page.setViewportSize({ width: 1920, height: 1080 });
    await helper.navigateToInventory();

    // All main elements should be visible on desktop
    await expect(page.locator('[data-testid="search-section"]')).toBeVisible();
    await expect(page.locator('[data-testid="filters-section"]')).toBeVisible();
    await expect(page.locator('[data-testid="actions-section"]')).toBeVisible();
    await expect(page.locator('[data-testid="inventory-table"]')).toBeVisible();

    // Test tablet layout
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(500); // Allow layout to adjust

    // Elements should still be visible but may be reorganized
    await expect(page.locator('[data-testid="search-section"]')).toBeVisible();
    await expect(page.locator('[data-testid="inventory-table"]')).toBeVisible();

    // Test mobile layout
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);

    // Check if mobile menu exists or elements are collapsed
    if (await page.locator('[data-testid="mobile-menu-toggle"]').isVisible()) {
      await page.locator('[data-testid="mobile-menu-toggle"]').click();
    }

    // Basic functionality should still work on mobile
    await expect(page.locator('[data-testid="inventory-table"]')).toBeVisible();

    // Reset to desktop
    await page.setViewportSize({ width: 1920, height: 1080 });
  });
});

test.describe('Inventory API Integration E2E', () => {
  test('API endpoints return correct response format', async ({ page }) => {
    // Navigate to inventory page to trigger API calls
    await page.goto('/inventory');

    // Intercept and validate API responses
    let apiResponsesValid = true;

    page.on('response', async (response) => {
      if (response.url().includes('/api/inventory')) {
        const contentType = response.headers()['content-type'];

        if (contentType?.includes('application/json')) {
          try {
            const data = await response.json();

            // Validate response structure based on endpoint
            if (response.request().method() === 'GET') {
              if (Array.isArray(data)) {
                // List endpoint
                data.forEach((item: any) => {
                  if (!item.uin || !item.itemId || item.itemNum === undefined) {
                    apiResponsesValid = false;
                    console.error('Invalid item structure:', item);
                  }
                });
              } else if (data.items && Array.isArray(data.items)) {
                // Paginated response
                if (!data.pagination || !data.total) {
                  apiResponsesValid = false;
                  console.error('Invalid paginated response:', data);
                }
              }
            } else if (response.request().method() === 'POST' && response.status() === 201) {
              // Create response should include auditId
              if (!data.auditId) {
                apiResponsesValid = false;
                console.error('Create response missing auditId:', data);
              }
            }
          } catch (error) {
            apiResponsesValid = false;
            console.error('Invalid JSON response:', error);
          }
        }
      }
    });

    // Trigger various API calls
    await page.waitForSelector('[data-testid="inventory-page"]');

    // Wait for initial load to complete
    await page.waitForTimeout(2000);

    // Perform a search to trigger more API calls
    const searchInput = page.locator('[data-testid="search-uin"]');
    if (await searchInput.isVisible()) {
      await searchInput.fill('12345');
      await page.locator('[data-testid="search-button"]').click();
      await page.waitForTimeout(1000);
    }

    expect(apiResponsesValid).toBe(true);
  });
});