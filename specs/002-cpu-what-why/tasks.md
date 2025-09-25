# 任务列表: 仪表盘 · 实时监控

**分支**: `002-cpu-what-why` | **日期**: 2025-01-24 | **规格**: [spec.md](./spec.md) | **计划**: [plan.md](./plan.md)

## 任务概览

基于设计文档和API合约，实现服务器实时监控仪表盘功能。按依赖顺序执行，确保每个任务完成后进行测试验证。

**总估时**: 6-8小时 | **任务数**: 8个 | **实现顺序**: 依赖驱动

## 任务清单

### T-01: 依赖库和基础配置
**类型**: 环境配置 | **估时**: 30分钟 | **优先级**: P0
**依赖**: 无 | **并行**: 否

**描述**:
安装systeminformation库并配置TypeScript类型定义，建立基础项目结构。

**验收标准**:
- [ ] `npm install systeminformation @types/systeminformation` 安装成功
- [ ] 创建 `src/types/dashboard.ts` 类型定义文件
- [ ] 创建 `src/lib/services/` 服务目录结构
- [ ] 验证systeminformation在Node.js环境中可正常调用
- [ ] TypeScript编译无错误

**输出文件**:
- `src/types/dashboard.ts` - 系统指标和仪表盘类型定义
- `src/lib/services/system-monitor.ts` - 空实现模板
- `src/lib/services/presence-tracker.ts` - 空实现模板

---

### T-02: SSE数据推送接口实现
**类型**: API开发 | **估时**: 1.5小时 | **优先级**: P0
**依赖**: T-01 | **并行**: 否

**描述**:
实现 `/api/dashboard/sse` 接口，通过Server-Sent Events每秒推送系统指标数据。

**技术要点**:
- 使用Next.js API Route实现SSE响应
- 集成systeminformation库获取CPU、内存、网络数据
- 实现NET_IFACE环境变量支持指定网卡
- 处理客户端连接断开和重连逻辑

**验收标准**:
- [ ] API端点 `/api/dashboard/sse` 响应SSE格式数据
- [ ] 每秒推送一次系统指标（CPU使用率、内存占用、网络流量）
- [ ] 支持多个并发SSE连接（最大50个）
- [ ] 客户端断开连接时正确清理资源
- [ ] 错误处理：系统调用失败时发送错误事件
- [ ] 通过curl验证SSE数据格式正确

**输出文件**:
- `src/app/api/dashboard/sse/route.ts` - SSE接口实现
- `src/lib/services/system-monitor.ts` - 系统监控服务完整实现

---

### T-03: 心跳接口和在线统计
**类型**: API开发 | **估时**: 1小时 | **优先级**: P0
**依赖**: T-01 | **并行**: 可与T-02并行

**描述**:
实现 `/api/presence/heartbeat` 接口，维护内存Map存储在线会话，支持5秒心跳间隔。

**技术要点**:
- POST接口接收sid参数（UUID格式）
- 内存Map结构存储会话信息：`{sessionId, lastHeartbeat, metadata}`
- 定时清理超时会话（30秒无心跳则清除）
- 返回当前在线人数统计

**验收标准**:
- [ ] API端点 `/api/presence/heartbeat?sid=<uuid>` 处理POST请求
- [ ] 验证sid参数为有效UUID格式，无效时返回400错误
- [ ] 更新会话最后心跳时间戳
- [ ] 返回当前总在线人数
- [ ] 后台任务每30秒清理过期会话
- [ ] 通过Postman测试多会话并发心跳

**输出文件**:
- `src/app/api/presence/heartbeat/route.ts` - 心跳接口实现
- `src/lib/services/presence-tracker.ts` - 在线状态跟踪服务

---

### T-04: 概览统计接口
**类型**: API开发 | **估时**: 45分钟 | **优先级**: P1
**依赖**: T-03 | **并行**: 可与T-02并行

**描述**:
实现 `/api/dashboard/summary` 接口，提供仪表盘概览页数据（今日注册数、在线人数、系统运行时间）。

**技术要点**:
- 集成在线人数统计（来自presence-tracker）
- 系统运行时间通过process.uptime()获取
- 预留今日注册数接口（模拟数据）

**验收标准**:
- [ ] API端点 `/api/dashboard/summary` 返回JSON格式概览数据
- [ ] 包含在线人数（来自心跳服务）
- [ ] 包含系统运行时间（毫秒格式）
- [ ] 包含今日注册数（首版使用模拟数据）
- [ ] 响应时间 < 200ms
- [ ] 通过API测试验证数据格式符合OpenAPI规范

**输出文件**:
- `src/app/api/dashboard/summary/route.ts` - 概览统计接口

---

### T-05: 网速测试接口
**类型**: API开发 | **估时**: 1小时 | **优先级**: P2
**依赖**: T-01 | **并行**: 可与其他API任务并行

**描述**:
实现 `/api/dashboard/speed` 接口，提供下行网速测试功能，支持1MB/5MB/10MB测试包。

**技术要点**:
- POST接口生成指定大小的测试数据包
- 设置正确的Content-Type和Content-Length头
- 客户端通过下载时间计算网速
- GET接口返回测速历史统计

**验收标准**:
- [ ] POST `/api/dashboard/speed` 生成测试数据包
- [ ] 支持size参数：1MB、5MB、10MB
- [ ] 设置正确的响应头（Content-Length、X-Test-Size等）
- [ ] GET接口返回测速历史记录（内存存储）
- [ ] 测试数据包下载正常，可计算准确网速
- [ ] 通过浏览器验证不同大小数据包的下载速度

**输出文件**:
- `src/app/api/dashboard/speed/route.ts` - 网速测试接口

---

### T-06: 仪表盘布局和导航
**类型**: UI开发 | **估时**: 1小时 | **优先级**: P0
**依赖**: 无 | **并行**: 可与API开发并行

**描述**:
创建仪表盘页面布局，包含"概览"和"实时监控"子菜单导航。

**技术要点**:
- 使用Next.js App Router布局模式
- 继承现有液态玻璃UI设计风格
- 响应式导航菜单适配桌面和移动端
- 子菜单高亮当前选中状态

**验收标准**:
- [ ] 路由 `/dashboard` 显示仪表盘页面
- [ ] 左侧或顶部导航包含"概览"和"实时监控"菜单
- [ ] 点击菜单正确切换到对应页面
- [ ] 当前菜单项高亮显示
- [ ] 页面布局符合液态玻璃设计风格
- [ ] 移动端显示正常，菜单可响应式收缩

**输出文件**:
- `src/app/dashboard/layout.tsx` - 仪表盘布局组件
- `src/app/dashboard/page.tsx` - 概览页面（占位符）
- `src/components/dashboard/DashboardNav.tsx` - 导航组件

---

### T-07: 实时监控页面和组件
**类型**: UI开发 | **估时**: 2小时 | **优先级**: P0
**依赖**: T-02, T-06 | **并行**: 否

**描述**:
实现 `/dashboard/realtime` 页面，显示4个监控卡片并集成SSE数据流。

**技术要点**:
- 4个指标卡片：CPU使用率、内存占用、上行网速、下行网速
- 集成EventSource连接到SSE接口
- 实现自动重连逻辑
- 数值动画和状态指示器
- 连接状态显示（连接中、正常、断开）

**验收标准**:
- [ ] 路由 `/dashboard/realtime` 显示实时监控页面
- [ ] 4个监控卡片布局整齐，符合设计规范
- [ ] SSE连接自动建立，数据每秒更新
- [ ] CPU和内存百分比显示正确，包含进度条或环形图
- [ ] 网速显示Mbps单位，包含上行/下行和网卡名称
- [ ] 连接中断时显示重连状态
- [ ] 网络恢复后自动重连成功
- [ ] 数值变化有平滑动画效果

**输出文件**:
- `src/app/dashboard/realtime/page.tsx` - 实时监控页面
- `src/components/dashboard/RealtimeMonitor.tsx` - 监控主组件
- `src/components/dashboard/ServerMetricCard.tsx` - 指标卡片组件
- `src/lib/utils/sse-client.ts` - SSE客户端工具

---

### T-08: 集成测试和验证
**类型**: 测试验证 | **估时**: 1.5小时 | **优先级**: P0
**依赖**: T-07 | **并行**: 否

**描述**:
执行完整的端到端测试，验证所有功能按quickstart.md要求正常工作。

**测试场景**:
- 用户访问流程：登录 → 仪表盘 → 实时监控
- SSE连接和数据更新验证
- 网络中断重连测试
- 多用户心跳并发测试
- 性能指标验证（延迟、内存使用等）

**验收标准**:
- [ ] 按quickstart.md执行所有验证步骤
- [ ] 功能验收清单全部通过
- [ ] 性能验收指标达标（SSE延迟<1秒，API响应<200ms）
- [ ] 界面验收确认（响应式、主题一致性）
- [ ] 安全验收通过（身份验证、无敏感数据）
- [ ] 浏览器兼容性测试（Chrome、Firefox、Edge）
- [ ] 系统兼容性测试（Windows、Linux开发环境）

**输出文件**:
- `tests/integration/dashboard-api.test.ts` - API集成测试
- `tests/e2e/dashboard-monitoring.test.ts` - 端到端测试
- 验收报告（更新quickstart.md清单状态）

---

## 实施策略

### 开发顺序
1. **第1轮 (并行)**: T-01依赖配置 → T-06布局开发
2. **第2轮 (并行)**: T-02 SSE接口 + T-03心跳接口 + T-04概览接口
3. **第3轮 (可选)**: T-05网速测试（优先级P2，可后续补充）
4. **第4轮 (依赖)**: T-07监控页面（依赖T-02和T-06）
5. **第5轮 (验证)**: T-08集成测试

### 质量保证
- **TDD原则**: API任务包含合约测试，先写测试再实现
- **渐进交付**: 每完成一个任务立即进行单元测试
- **性能监控**: T-02 SSE实现时监控内存和连接数
- **错误处理**: 所有API实现统一错误响应格式

### 风险控制
- **系统权限**: 确保systeminformation库有读取系统信息权限
- **并发连接**: SSE连接数限制防止资源泄漏
- **内存管理**: 定期清理过期会话和历史数据
- **浏览器兼容**: SSE和EventSource的浏览器支持验证

---
*基于Constitution v1.0.0 - 参见 `/.specify/memory/constitution.md`*