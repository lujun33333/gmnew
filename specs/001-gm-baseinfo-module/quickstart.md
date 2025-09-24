# Quick Start: GM工具BaseInfo模块

**功能**: BaseInfo模块快速开发和测试指南
**更新日期**: 2025-09-24

## 环境准备

### 系统要求
- Node.js 18+
- MySQL 8.0+
- npm 或 yarn 包管理器

### 项目初始化
```bash
# 克隆项目
git clone <repository-url>
cd gm-baseinfo-module

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
```

### 环境变量配置
```env
# 数据库连接
DATABASE_URL="mysql://username:password@localhost:3306/gm_tool"

# JWT密钥
JWT_SECRET="your-super-secret-jwt-key"

# 应用配置
NEXT_PUBLIC_APP_NAME="GM Tool"
NEXT_PUBLIC_API_BASE_URL="http://localhost:3000/api"

# 开发环境
NODE_ENV="development"
```

## 数据库设置

### 数据库初始化
```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev --name init

# 填充种子数据
npx prisma db seed
```

### 验证数据库连接
```bash
# 打开Prisma Studio查看数据
npx prisma studio
```

## 开发环境启动

### 启动开发服务器
```bash
# 开发模式启动
npm run dev

# 或使用yarn
yarn dev
```

访问 http://localhost:3000/baseinfo 查看BaseInfo管理界面。

## API接口测试

### 创建测试用户
```bash
# 使用curl创建新玩家
curl -X POST http://localhost:3000/api/baseinfo \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "nickname": "测试玩家001",
    "gender": 0,
    "money": 1000,
    "reason": "测试创建"
  }'
```

### 查询玩家列表
```bash
# 获取玩家列表（分页）
curl -X GET "http://localhost:3000/api/baseinfo?page=1&pageSize=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 按昵称搜索
curl -X GET "http://localhost:3000/api/baseinfo?nickname=测试" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 按UIN精确查找
curl -X GET "http://localhost:3000/api/baseinfo?uin=1001" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 更新玩家信息
```bash
# PATCH更新玩家金币
curl -X PATCH http://localhost:3000/api/baseinfo/1001 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "money": 5000,
    "version": "0",
    "reason": "充值奖励"
  }'
```

### 查看审计记录
```bash
# 获取审计日志
curl -X GET "http://localhost:3000/api/audit?targetUin=1001" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 功能验证清单

### 基础CRUD功能
- [ ] ✅ 创建新玩家 - POST /api/baseinfo
- [ ] ✅ 查询玩家列表 - GET /api/baseinfo
- [ ] ✅ 查询玩家详情 - GET /api/baseinfo/{uin}
- [ ] ✅ 更新玩家信息 - PATCH /api/baseinfo/{uin}
- [ ] ✅ 删除玩家 - DELETE /api/baseinfo/{uin}

### 搜索功能
- [ ] ✅ UIN精确搜索
- [ ] ✅ 昵称模糊搜索
- [ ] ✅ 分页显示（默认100条/页）
- [ ] ✅ 多字段排序

### 权限控制
- [ ] ✅ viewer角色：仅查看自己资料
- [ ] ✅ editor角色：查看和编辑他人信息
- [ ] ✅ admin角色：全部权限包括删除

### 审计功能
- [ ] ✅ 写操作生成审计记录
- [ ] ✅ 记录变更前后状态
- [ ] ✅ 生成回滚SQL脚本
- [ ] ✅ 返回审计编号

### 并发控制
- [ ] ✅ 乐观锁版本号检测
- [ ] ✅ 并发冲突友好提示
- [ ] ✅ 版本号自动递增

### UI功能
- [ ] ✅ 液态玻璃视觉效果
- [ ] ✅ 深/浅色主题切换
- [ ] ✅ 响应式布局适配
- [ ] ✅ 字段级差异预览
- [ ] ✅ 二次确认对话框

## 测试用例执行

### 单元测试
```bash
# 运行所有单元测试
npm run test:unit

# 运行特定测试文件
npm run test:unit -- baseinfo.service.test.ts

# 查看测试覆盖率
npm run test:coverage
```

### 集成测试
```bash
# 运行集成测试
npm run test:integration

# 特定集成测试
npm run test:integration -- api/baseinfo
```

### E2E测试
```bash
# 启动E2E测试
npm run test:e2e

# Playwright UI模式
npm run test:e2e:ui

# 生成测试报告
npm run test:e2e:report
```

## 性能验证

### 数据库性能测试
```bash
# 创建大量测试数据
npm run seed:performance

# 运行性能测试脚本
npm run test:performance
```

### API响应时间验证
- 列表查询 < 200ms
- 详情查询 < 100ms
- 更新操作 < 300ms
- 删除操作 < 200ms

## 部署准备

### 生产构建
```bash
# 构建生产版本
npm run build

# 启动生产服务器
npm run start
```

### 数据库迁移（生产）
```bash
# 生产环境迁移
npx prisma migrate deploy

# 检查迁移状态
npx prisma migrate status
```

## 常见问题排查

### 数据库连接问题
```bash
# 测试数据库连接
npx prisma db pull

# 重置数据库（开发环境）
npx prisma migrate reset
```

### API权限问题
```bash
# 检查JWT token有效性
curl -X GET http://localhost:3000/api/auth/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 版本冲突问题
```bash
# 获取最新版本号
curl -X GET http://localhost:3000/api/baseinfo/1001 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  | jq '.data.version'
```

## 开发工具推荐

### VS Code扩展
- Prisma (官方扩展)
- ESLint
- Prettier
- Thunder Client (API测试)
- GitLens

### 调试工具
- Chrome DevTools
- React Developer Tools
- Prisma Studio
- MySQL Workbench

## 下一步计划

1. **完成核心功能实现** - 按照tasks.md执行开发任务
2. **完善测试覆盖** - 确保测试覆盖率达到90%+
3. **性能优化** - 数据库查询优化和缓存策略
4. **安全加固** - 输入验证和权限细化
5. **监控接入** - 日志收集和性能监控

---
**快速开始状态**: Complete ✓
**准备开始**: /tasks命令生成具体开发任务