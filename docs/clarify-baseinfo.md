# 风险澄清与默认约束 - BaseInfo模块

## 字段校验规则

### 基础字段约束
| 字段名 | 类型 | 长度/范围 | 可空 | 默认值 | 校验规则 |
|--------|------|-----------|------|---------|----------|
| Uin | int | PK | 否 | 自增 | 正整数，全局唯一 |
| NickName | varchar(255) | 1-255字符 | 否 | 无 | **允许重复**，敏感词过滤 |
| Gender | int | 0-1 | 否 | 0 | 0=男，1=女 |
| Experience | int | ≥0 | 否 | 0 | 非负整数 |
| SuperMoney | bigint | ≥0 | 否 | 0 | 非负长整型 |
| Money | int | ≥0 | 否 | 30 | 非负整数 |
| CurHonor | int | ≥0 | 否 | 0 | 非负整数 |
| Charm | int | ≥0 | 否 | 0 | 非负整数 |
| DanceExp | int | ≥0 | 否 | 0 | 非负整数 |
| Coupons | int | ≥0 | 否 | 0 | 非负整数 |
| RegTime | int | Unix时间戳 | 否 | 当前时间 | **只读字段** |
| Signature | varchar(255) | 0-255字符 | 是 | null | 支持emoji |
| BugletTalk | int | - | 是 | null | 业务字段 |
| SecPwd | varchar(255) | 6-50字符 | 是 | null | **敏感字段，仅支持重置** |
| SecPwdStatus | int | 0-1 | 是 | 0 | 0=关闭，1=开启 |
| SpeclEffect | int | 0-1 | 是 | 0 | 0=关闭，1=开启 |
| QQ | varchar(255) | 5-15字符 | 是 | null | 数字格式验证 |
| version | bigint | ≥0 | 否 | 0 | **乐观锁版本号** |

### 特殊字段处理
- **RegTime**: 创建时自动设置，界面仅展示不可编辑
- **NickName**: 无唯一性约束，通过Uin区分同名用户，集成敏感词检测
- **SecPwd**: 高敏感字段，不支持查看和编辑，仅提供重置功能

## PATCH操作白名单

### 可修改字段列表
```
NickName, Gender, Experience, SuperMoney, Money, CurHonor,
Charm, DanceExp, Coupons, Signature, BugletTalk,
SecPwdStatus, SpeclEffect, QQ
```

### 不可修改字段表
```
Uin (主键), RegTime (只读), SecPwd (仅重置), version (系统管理)
```

### 敏感/高风险字段要求
- **SuperMoney/Money**: 任何数值变更都触发二次确认
- **SecPwd**: 不支持PATCH，独立重置接口处理
- **所有字段**: 基于澄清结果，任何变更都需要二次确认

## BigInt处理策略

### API数据格式
- **出参**: 所有bigint字段（SuperMoney）输出为字符串格式
- **入参**: 接受数字和字符串两种格式，统一转换为bigint存储
- **精度**: 保证JavaScript Number.MAX_SAFE_INTEGER范围内精度

### 转换示例
```json
// 出参格式
{
  "SuperMoney": "9007199254740991"  // 字符串
}

// 入参支持
{
  "SuperMoney": 1000000  // 数字
}
// 或
{
  "SuperMoney": "1000000"  // 字符串
}
```

## 审计字段设计

### 审计表结构
```sql
id (bigint, PK, 自增)
operator_id (varchar(50), 操作员ID)
role (varchar(20), 操作员角色: viewer/editor/admin)
action (varchar(20), 操作类型: CREATE/UPDATE/DELETE)
module (varchar(50), 固定值: "baseinfo")
target_uin (int, 目标玩家Uin)
reason (text, 变更原因)
before_json (json, 变更前数据快照)
after_json (json, 变更后数据快照)
rollback_sql (text, 回滚SQL脚本)
idempotency_key (varchar(64), 幂等键)
ip (varchar(45), 客户端IP)
user_agent (text, 客户端UA)
created_at (timestamp, 创建时间)
```

### 生成与幂等策略
- **幂等键生成**: `MD5(operator_id + target_uin + action + timestamp_ms)`
- **回滚SQL**: 自动生成UPDATE语句恢复before_json状态
- **审计记录**: 每次写操作前生成，成功后提交

## 并发一致性控制

### 乐观锁实现
- **版本号字段**: `version (bigint)`，每次更新自动递增
- **冲突检测**: WHERE条件携带版本号 `WHERE uin = ? AND version = ?`
- **失败处理**: 版本号不匹配时返回冲突错误，要求重新获取最新数据

### 更新示例
```sql
UPDATE baseinfo SET
  money = ?, version = version + 1
WHERE uin = ? AND version = ?
```

## 大额阈值与二次确认

### 确认触发条件
基于澄清结果：**任何字段的任何变更都需要二次确认**

### 确认流程
1. 用户提交变更 → 显示字段级Diff
2. 用户输入变更原因 → 必填项校验
3. 用户点击最终确认 → 执行数据库写入
4. 系统返回审计编号 → 支持后续追溯

## 分页与索引策略

### 分页配置
- **默认页面大小**: 100条记录/页
- **最大页面大小**: 1000条记录/页
- **支持参数**: `page`, `pageSize`, `sortBy`, `sortOrder`

### 数据库索引
```sql
-- 主要搜索索引
CREATE INDEX idx_baseinfo_uin ON baseinfo(uin);
CREATE INDEX idx_baseinfo_nickname ON baseinfo(nickname);
CREATE INDEX idx_baseinfo_regtime ON baseinfo(regtime);

-- 复合索引优化
CREATE INDEX idx_baseinfo_search ON baseinfo(nickname, regtime);
```

## 错误码约定

### HTTP状态码映射
| 状态码 | 场景 | 说明 |
|--------|------|------|
| 200 | 成功 | 操作成功 |
| 400 | 参数错误 | 请求参数不合法 |
| 401 | 未认证 | 用户未登录 |
| 403 | 权限不足 | 角色权限不够 |
| 409 | 并发冲突 | 乐观锁版本号冲突 |
| 422 | 校验失败 | 业务规则校验失败 |
| 500 | 系统错误 | 内部服务错误 |

### 业务错误码
```
BASEINFO_1001: 玩家不存在
BASEINFO_1002: 昵称包含敏感词
BASEINFO_1003: 数据版本冲突，请刷新后重试
BASEINFO_1004: 字段值超出允许范围
BASEINFO_1005: 变更原因不能为空
```

## RBAC权限边界

### 角色权限矩阵
| 操作 | viewer | editor | admin |
|------|---------|---------|-------|
| 查看自己资料 | ✅ | ✅ | ✅ |
| 查看他人资料 | ❌ | ✅ | ✅ |
| 搜索玩家 | ❌ | ✅ | ✅ |
| 创建玩家 | ❌ | ✅ | ✅ |
| 编辑信息 | ❌ | ✅ | ✅ |
| 删除玩家 | ❌ | ❌ | ✅ |
| 查看审计日志 | ❌ | 部分 | ✅ |
| 字段可见性配置 | ❌ | ❌ | ✅ |

### 字段级权限
- **敏感字段**: SecPwd仅admin可见（脱敏）
- **金币字段**: SuperMoney仅editor及以上可见
- **审计字段**: version字段对所有角色不可见

## 速率限制与安全

### API限流策略
- **查询操作**: 100次/分钟/用户
- **写操作**: 30次/分钟/用户
- **搜索操作**: 60次/分钟/用户

### 日志脱敏规则
```javascript
// 敏感字段脱敏
SecPwd: "******"
QQ: "138****1234"  // 保留前3后4位

// 审计日志脱敏
before_json: 对敏感字段进行脱敏后记录
after_json: 对敏感字段进行脱敏后记录
```

## 测试覆盖点清单

### 功能测试点
- [ ] Uin精确搜索：存在/不存在/格式错误
- [ ] NickName模糊搜索：中文/英文/特殊字符/敏感词
- [ ] 分页功能：首页/末页/边界值/空结果
- [ ] CRUD操作：创建/查看/更新/删除各场景
- [ ] 权限控制：三种角色的权限边界测试
- [ ] 并发控制：版本号冲突/乐观锁机制
- [ ] 审计功能：记录生成/回滚SQL/幂等性
- [ ] 二次确认：所有变更的确认流程

### 数据边界测试
- [ ] 字段长度：临界值/超长/空值测试
- [ ] 数值范围：负数/零值/最大值/溢出
- [ ] 特殊字符：emoji/SQL注入/XSS攻击
- [ ] BigInt精度：JavaScript安全范围边界
- [ ] 并发场景：多用户同时编辑

## 时间与时区规则

### 时间字段处理
- **RegTime**: Unix时间戳（秒），UTC时区存储
- **created_at**: ISO 8601格式，带时区信息
- **前端显示**: 根据用户时区本地化显示

### 时区转换示例
```javascript
// 存储格式（UTC）
RegTime: 1695542400  // Unix timestamp

// 显示格式（用户时区）
"2023-09-24 08:00:00 GMT+8"
```

---

**版本**: 1.0.0 | **创建日期**: 2025-09-24 | **最后更新**: 2025-09-24