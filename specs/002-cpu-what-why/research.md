# Research: 仪表盘 · 实时监控

## Technical Research Summary

### SSE (Server-Sent Events) Implementation
**Decision**: 使用Next.js API Routes实现SSE推送
**Rationale**:
- Next.js 15原生支持流式响应和Server-Sent Events
- 比WebSocket简单，适合单向数据推送场景
- 自动处理连接管理和重连机制
- 无需额外WebSocket服务器配置

**Alternatives considered**:
- WebSocket: 过于复杂，双向通信能力用不上
- 轮询: 延迟高，服务器负载大

### 系统监控数据获取
**Decision**: 使用systeminformation库获取系统指标
**Rationale**:
- 跨平台支持（Linux/Windows/macOS）
- 提供丰富的系统指标API（CPU、内存、网络、磁盘等）
- 活跃维护，性能优秀
- 支持异步调用，适合高频监控

**Alternatives considered**:
- 原生系统调用: 复杂度高，跨平台兼容性差
- os模块: 功能有限，无法获取网络流量等详细信息

### 在线状态跟踪
**Decision**: 内存Map存储会话状态（首版），可扩展至Redis
**Rationale**:
- 简单快速，适合MVP版本
- 内存访问延迟极低（<1ms）
- 单机部署无需额外依赖
- 后续可无缝扩展至Redis集群

**Alternatives considered**:
- Redis: 增加部署复杂度，首版不必要
- 数据库: 心跳频繁写入影响性能

### 网络流量监控
**Decision**: 通过环境变量NET_IFACE指定监控网卡，默认主网卡
**Rationale**:
- systeminformation库支持按网卡获取流量统计
- 累计字节数差值计算实时速率
- 配置化管理，适应不同服务器环境

**Alternatives considered**:
- 自动检测主网卡: 复杂且可能不准确
- 监控所有网卡: 数据冗余，界面复杂

### 前端实时更新
**Decision**: React组件配合EventSource API消费SSE流
**Rationale**:
- EventSource自动处理重连和错误恢复
- React hooks管理连接生命周期
- 状态管理简单，无需Redux

**Alternatives considered**:
- fetch流式请求: 手动处理连接管理复杂
- 第三方SSE库: 增加依赖，Next.js原生支持已足够

## Performance Considerations

### 数据刷新频率
- 系统指标: 1秒更新（CPU、内存、网络）
- 在线人数: 5秒更新（基于心跳）
- 网速测试: 按需触发

### 内存使用优化
- 在线会话Map定时清理过期数据
- systeminformation库调用结果缓存500ms
- SSE连接数限制在50个以内

### 网络带宽优化
- SSE仅传输JSON文本数据
- 数据压缩（gzip）
- 增量更新策略（仅传输变化数据）

## Security & Privacy

### 数据安全
- 不收集、传输任何密码或敏感信息
- 仅监控系统性能指标和匿名在线统计
- 继承现有RBAC权限控制

### 访问控制
- 要求用户登录后才能访问监控界面
- 审计日志记录监控页面访问
- 90天日志保留策略

## Deployment & Operations

### 跨平台支持
- Node.js运行时兼容Linux/Windows
- systeminformation库处理系统差异
- 通过环境变量适配不同系统配置

### 运维监控
- SSE连接状态健康检查
- 系统监控服务异常告警
- 性能指标自监控（监控系统本身的CPU/内存使用）