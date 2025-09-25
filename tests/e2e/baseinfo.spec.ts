import { test, expect } from '@playwright/test'

test.describe('BaseInfo Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('用户登录流程', async ({ page }) => {
    await expect(page).toHaveTitle(/GM BaseInfo Tool/)

    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')

    await page.click('button[type="submit"]')

    await expect(page.locator('text=欢迎，admin')).toBeVisible()
    await expect(page.locator('text=角色: 管理员')).toBeVisible()
  })

  test('管理员功能测试', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await expect(page.locator('text=BaseInfo 管理')).toBeVisible()

    await expect(page.locator('button:has-text("新增")')).toBeVisible()

    const table = page.locator('table')
    await expect(table.locator('th:has-text("金币")')).toBeVisible()
    await expect(table.locator('th:has-text("密码状态")')).toBeVisible()
    await expect(table.locator('th:has-text("特效")')).toBeVisible()
  })

  test('编辑者权限限制', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'editor')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await expect(page.locator('text=角色: 编辑者')).toBeVisible()

    await expect(page.locator('button:has-text("新增")')).toBeVisible()

    const table = page.locator('table')
    await expect(table.locator('th:has-text("金币")')).not.toBeVisible()
    await expect(table.locator('th:has-text("密码状态")')).not.toBeVisible()
    await expect(table.locator('th:has-text("特效")')).not.toBeVisible()
  })

  test('查看者权限限制', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'viewer')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await expect(page.locator('text=角色: 查看者')).toBeVisible()

    await expect(page.locator('button:has-text("新增")')).not.toBeVisible()

    const editButtons = page.locator('button:has([data-testid="edit-icon"])')
    await expect(editButtons.first()).not.toBeVisible()
  })

  test('搜索功能', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await page.fill('input[placeholder="搜索 UIN"]', '123456')
    await page.fill('input[placeholder="搜索昵称"]', 'test')

    await page.click('button:has-text("搜索")')

    await expect(page.url()).toContain('uin=123456')
  })

  test('分页功能', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    const pagination = page.locator('[role="navigation"], .pagination, button:has-text("下一页")')
    await expect(pagination).toBeVisible()
  })

  test('排序功能', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await page.click('th:has-text("UIN")')

    await expect(page.locator('th:has-text("UIN ↑"), th:has-text("UIN ↓")')).toBeVisible()
  })

  test('主题切换功能', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    const themeToggle = page.locator('button[aria-label="切换主题"], button:has([class*="sun"]), button:has([class*="moon"])')
    await themeToggle.click()

    const html = page.locator('html')
    const isDark = await html.getAttribute('class')
    expect(isDark).toContain('dark')
  })

  test('登出功能', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await page.click('button:has-text("登出")')

    await expect(page.locator('text=用户登录')).toBeVisible()
    await expect(page.locator('input[placeholder="用户名"]')).toBeVisible()
  })

  test('响应式设计', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })

    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    await expect(page.locator('text=BaseInfo 管理')).toBeVisible()

    const table = page.locator('table')
    await expect(table).toBeVisible()
  })

  test('错误处理', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'invalid')
    await page.fill('input[placeholder="密码"]', 'invalid')

    await page.click('button[type="submit"]')

    await expect(page.locator('text=用户名或密码错误')).toBeVisible()
  })

  test('液体玻璃视觉效果', async ({ page }) => {
    await page.fill('input[placeholder="用户名"]', 'admin')
    await page.fill('input[placeholder="密码"]', 'password')
    await page.click('button[type="submit"]')

    const glassCard = page.locator('.glass-card').first()
    await expect(glassCard).toBeVisible()

    const glassButton = page.locator('.glass-button').first()
    await expect(glassButton).toBeVisible()

    const liquidGradient = page.locator('.liquid-gradient')
    await expect(liquidGradient).toBeVisible()

    const floatingOrbs = page.locator('.floating-orbs')
    await expect(floatingOrbs).toBeVisible()
  })
})