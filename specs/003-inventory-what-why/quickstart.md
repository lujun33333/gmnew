# 快速开始指南：玩家背包（Inventory）

**生成时间**: 2025-09-25
**阶段**: 1 - 集成测试场景

本指南提供了将用户故事转化为可执行测试的分步验证场景。

## 前置条件

- GM Tool 运行在 `http://localhost:3000`
- 测试玩家 UIN: `12345`
- 管理员用户凭证（用于删除测试）
- 数据库已填充基础物品定义

## 测试场景

### 场景1：GM查看玩家背包
**用户故事**：作为GM，我需要通过分页查看玩家的完整背包

```bash
# 步骤1：导航到背包入口页面
curl -X GET "http://localhost:3000/inventory"
# 期望结果：返回包含UIN输入表单的HTML页面

# 步骤2：输入玩家UIN并导航到背包页面
curl -X GET "http://localhost:3000/players/12345/inventory"
# 期望结果：重定向到背包管理页面

# 步骤3：通过API获取背包数据
curl -X GET "http://localhost:3000/api/players/12345/inventory?page=1&pageSize=20" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回包含物品数组和分页信息的JSON响应

# 步骤4：验证分页功能
curl -X GET "http://localhost:3000/api/players/12345/inventory?page=2&pageSize=10" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回不同的物品集合（如果有的话）
```

**成功标准**：
- ✅ 入口页面加载并接受UIN输入
- ✅ 背包页面显示并具有正确布局
- ✅ API返回分页结果
- ✅ 分页控件功能正常
- ✅ 物品名称从itemallnew表正确解析

### 场景2：GM搜索特定物品
**用户故事**：作为GM，我需要按ID、名称、类型或状态筛选物品

```bash
# 步骤1：按精确物品ID搜索
curl -X GET "http://localhost:3000/api/players/12345/inventory?itemId=1001" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：只返回itemId=1001的物品

# 步骤2：按物品名称搜索（模糊匹配）
curl -X GET "http://localhost:3000/api/players/12345/inventory?itemName=sword" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回名称包含"sword"的物品

# 步骤3：按物品类型筛选
curl -X GET "http://localhost:3000/api/players/12345/inventory?itemType=2" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：只返回类型为2的物品

# 步骤4：按状态筛选
curl -X GET "http://localhost:3000/api/players/12345/inventory?status=1" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：只返回激活状态的物品（status=1）

# 步骤5：组合筛选
curl -X GET "http://localhost:3000/api/players/12345/inventory?itemType=2&status=1&itemName=magic" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回符合所有条件的物品
```

**成功标准**：
- ✅ 精确itemId搜索返回准确匹配
- ✅ 名称搜索执行不区分大小写的模糊匹配
- ✅ 类型和状态筛选器正确工作
- ✅ 可以组合多个筛选器
- ✅ 空结果得到优雅处理

### 场景3：GM为玩家添加新物品
**用户故事**：作为GM，我需要向玩家背包添加物品

```bash
# 步骤1：添加全新物品
curl -X POST "http://localhost:3000/api/players/12345/inventory" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{
    "itemId": 2001,
    "itemNum": 5,
    "itemType": 1,
    "status": 1
  }'
# 期望结果：返回201状态码，物品已创建，返回auditId

# 步骤2：再次添加相同物品（应该合并数量）
curl -X POST "http://localhost:3000/api/players/12345/inventory" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{
    "itemId": 2001,
    "itemNum": 3,
    "itemType": 1,
    "status": 1
  }'
# 期望结果：返回200状态码，数量合并为8，merged=true标志

# 步骤3：验证物品存在且数量正确
curl -X GET "http://localhost:3000/api/players/12345/inventory?itemId=2001" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回itemNum=8的物品
```

**成功标准**：
- ✅ 新物品创建返回201状态码
- ✅ 重复物品合并数量（200状态码）
- ✅ 所有操作都生成AuditId
- ✅ 物品在后续背包列表中显示
- ✅ 物品名称从itemallnew表正确解析

### 场景4：GM调整物品数量
**用户故事**：作为GM，我需要使用增量操作修改物品数量

```bash
# 步骤1：获取当前物品详情
ITEM_ID=$(curl -s -X GET "http://localhost:3000/api/players/12345/inventory?itemId=2001" \
  -H "Authorization: Bearer $GM_TOKEN" | jq -r '.data.items[0].id')

# 步骤2：增加数量10个
curl -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemNumDelta": 10}'
# 期望结果：数量增加到18（8+10）

# 步骤3：减少数量5个
curl -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemNumDelta": -5}'
# 期望结果：数量减少到13（18-5）

# 步骤4：尝试创建负数量（应该失败）
curl -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemNumDelta": -50}'
# 期望结果：400错误，数量会变为负数

# 步骤5：设置绝对数量
curl -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemNum": 25}'
# 期望结果：数量精确设置为25
```

**成功标准**：
- ✅ 正增量正确增加数量
- ✅ 负增量正确减少数量
- ✅ 会导致负数量的操作被拒绝
- ✅ 绝对数量赋值功能正常
- ✅ 所有修改都返回AuditId
- ✅ 不能同时指定itemNum和itemNumDelta

### 场景5：GM查看物品详情和审计历史
**用户故事**：作为GM，我需要查看完整的物品详情和变更历史

```bash
# 步骤1：获取详细物品视图
curl -X GET "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：返回完整物品详情加上审计历史

# 步骤2：验证审计历史包含最近变更
# 应该包括CREATE、UPDATE操作及时间戳和操作者
```

**成功标准**：
- ✅ 显示所有物品字段
- ✅ 包含物品定义详情
- ✅ 显示最近审计历史（最后10条记录）
- ✅ 审计条目包括操作类型、时间戳、操作者

### 场景6：管理员删除物品（破坏性操作）
**用户故事**：作为管理员，我需要在适当确认和审计跟踪下删除物品

```bash
# 步骤1：以非管理员身份尝试删除（应该失败）
curl -X DELETE "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EDITOR_TOKEN" \
  -d '{"reason": "Test deletion"}'
# 期望结果：403 Forbidden

# 步骤2：不提供原因尝试删除（应该失败）
curl -X DELETE "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{}'
# 期望结果：400 Bad Request，需要原因

# 步骤3：以管理员角色和原因成功删除
curl -X DELETE "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"reason": "Item duplication error, removing duplicate"}'
# 期望结果：200成功，返回auditId

# 步骤4：验证物品不再存在
curl -X GET "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：404 Not Found
```

**成功标准**：
- ✅ 只有管理员角色可以删除物品
- ✅ 删除时原因是必需的
- ✅ 成功删除会从背包中移除物品
- ✅ 删除操作生成AuditId
- ✅ 审计日志包含删除原因和回滚SQL

### 场景7：性能和边界情况
**用户故事**：系统高效处理大型背包和并发操作

```bash
# 步骤1：测试大型背包分页
curl -X GET "http://localhost:3000/api/players/12345/inventory?pageSize=100" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：即使大型背包响应时间<200ms

# 步骤2：测试并发修改（使用并行请求模拟）
for i in {1..5}; do
  curl -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $GM_TOKEN" \
    -d '{"itemNumDelta": 1}' &
done
wait
# 期望结果：所有操作成功完成或优雅处理冲突

# 步骤3：测试无效输入
curl -X POST "http://localhost:3000/api/players/12345/inventory" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemId": "invalid", "itemNum": -5}'
# 期望结果：400验证错误，带有清晰消息

# 步骤4：测试不存在的玩家
curl -X GET "http://localhost:3000/api/players/999999/inventory" \
  -H "Authorization: Bearer $GM_TOKEN"
# 期望结果：404 Player not found
```

**成功标准**：
- ✅ API响应P95延迟低于200ms
- ✅ 并发操作处理无数据损坏
- ✅ 输入验证防止无效数据
- ✅ 所有失败情况都有清晰错误消息
- ✅ 返回正确的HTTP状态码

## 前端用户旅程测试

### 完整GM工作流程
**用户故事**：GM执行完整的背包管理工作流程

```javascript
// Playwright E2E 测试场景
test('完整GM背包管理工作流程', async ({ page }) => {
  // 步骤1：以GM用户登录
  await page.goto('http://localhost:3000/login');
  await page.fill('[data-testid=username]', 'gm_user');
  await page.fill('[data-testid=password]', 'password');
  await page.click('[data-testid=login-button]');

  // 步骤2：导航到背包
  await page.click('[data-testid=sidebar-inventory]');
  await expect(page).toHaveURL('/inventory');

  // 步骤3：输入玩家UIN
  await page.fill('[data-testid=uin-input]', '12345');
  await page.click('[data-testid=search-button]');
  await expect(page).toHaveURL('/players/12345/inventory');

  // 步骤4：等待背包列表加载
  await page.waitForSelector('[data-testid=inventory-table]');
  await expect(page.locator('[data-testid=loading-indicator]')).toBeHidden();

  // 步骤5：使用搜索/筛选功能
  await page.fill('[data-testid=item-search]', 'sword');
  await page.click('[data-testid=filter-button]');
  await page.waitForLoadState('networkidle');

  // 步骤6：查看物品详情
  await page.click('[data-testid=item-row]:first-child [data-testid=view-details]');
  await expect(page.locator('[data-testid=item-detail-modal]')).toBeVisible();
  await expect(page.locator('[data-testid=audit-history]')).toBeVisible();

  // 步骤7：编辑物品数量（增量操作）
  await page.click('[data-testid=edit-item-button]');
  await page.fill('[data-testid=quantity-delta]', '5');
  await page.click('[data-testid=confirm-edit]');

  // 验证差异预览
  await expect(page.locator('[data-testid=diff-preview]')).toContainText('+5');

  // 二次确认
  await page.click('[data-testid=final-confirm]');
  await expect(page.locator('[data-testid=success-message]')).toBeVisible();

  // 步骤8：添加新物品
  await page.click('[data-testid=add-item-button]');
  await page.selectOption('[data-testid=item-select]', '2002');
  await page.fill('[data-testid=quantity-input]', '10');
  await page.click('[data-testid=confirm-add]');
  await expect(page.locator('[data-testid=success-message]')).toBeVisible();

  // 步骤9：验证物品出现在列表中
  await page.fill('[data-testid=item-search]', '');
  await page.click('[data-testid=filter-button]');
  await expect(page.locator('[data-testid=inventory-table] tr')).toContainText('Item 2002');
});
```

**成功标准**：
- ✅ 完整GM工作流程无错误执行
- ✅ 所有UI交互按预期工作
- ✅ 数据变更正确持久化和显示
- ✅ 加载状态和错误处理正常工作
- ✅ 响应式设计在不同屏幕尺寸下工作

## 性能基准

### 负载测试结果
```bash
# 对背包列表端点运行负载测试
ab -n 1000 -c 10 "http://localhost:3000/api/players/12345/inventory"

# 期望结果：
# - P95延迟 < 200ms
# - 0%错误率
# - 成功的并发连接
```

### 数据库性能
```sql
-- 验证索引正在使用
EXPLAIN SELECT * FROM player_inventory
WHERE uin = 12345 AND itemType = 1
ORDER BY obtainTime DESC
LIMIT 20;

-- 期望：使用(uin, itemType, obtainTime)索引
```

## 回滚测试

### 审计跟踪验证
```bash
# 步骤1：执行操作并获取auditId
AUDIT_ID=$(curl -s -X PATCH "http://localhost:3000/api/players/12345/inventory/$ITEM_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $GM_TOKEN" \
  -d '{"itemNumDelta": 5}' | jq -r '.auditId')

# 步骤2：从审计日志检索回滚SQL
curl -X GET "http://localhost:3000/api/audit/$AUDIT_ID/rollback" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
# 期望结果：有效的SQL可以逆转操作

# 步骤3：执行回滚（在受控测试环境中）
# SQL应该精确恢复之前的状态
```

**成功标准**：
- ✅ 所有操作生成有效审计跟踪
- ✅ 回滚SQL语法正确
- ✅ 回滚精确恢复之前状态
- ✅ 审计跟踪包含所有必需元数据

## 快速开始完成清单

### 阶段1 集成测试
- [ ] **场景1**：GM背包查看 ✅
- [ ] **场景2**：物品搜索和筛选 ✅
- [ ] **场景3**：新物品添加 ✅
- [ ] **场景4**：数量调整 ✅
- [ ] **场景5**：物品详情查看 ✅
- [ ] **场景6**：管理员物品删除 ✅
- [ ] **场景7**：性能和边界情况 ✅
- [ ] **前端E2E**：完整GM工作流程 ✅
- [ ] **性能**：负载测试通过 ✅
- [ ] **回滚**：审计跟踪验证 ✅

### 准备实施
本快速开始指南提供了验证所有功能需求的综合测试场景。实施团队应使用这些场景在部署前验证功能完整性。

**运行验证**：`npm run test:integration && npm run test:e2e && npm run test:performance`