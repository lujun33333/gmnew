# Data Model: 仪表盘 · 实时监控

## Core Entities

### ServerMetrics (服务器指标)
**Purpose**: 实时系统性能指标数据
**Lifecycle**: 实时计算，无持久化存储

```typescript
interface ServerMetrics {
  timestamp: number          // Unix时间戳 (ms)
  cpu: {
    usage: number           // CPU使用率百分比 (0-100)
    cores: number           // CPU核心数
    temperature?: number    // CPU温度 (如果支持)
  }
  memory: {
    total: number          // 总内存 (bytes)
    used: number           // 已用内存 (bytes)
    free: number           // 可用内存 (bytes)
    percentage: number     // 使用率百分比 (0-100)
  }
  network: {
    interface: string      // 网卡名称
    upload: number         // 上行速率 (Mbps)
    download: number       // 下行速率 (Mbps)
    totalRx: number        // 累计接收字节数
    totalTx: number        // 累计发送字节数
  }
  online: number           // 当前在线人数
}
```

**Validation Rules**:
- timestamp: 必须为有效Unix时间戳
- cpu.usage: 0-100之间的数值
- memory.percentage: 0-100之间的数值
- network.upload/download: 非负数值
- online: 非负整数

**State Transitions**:
- 每秒生成新的指标数据
- 无状态转换，每次都是全新数据

---

### NetworkInterface (网络接口)
**Purpose**: 网络接口配置和统计信息
**Lifecycle**: 系统启动时检测，运行期间监控流量

```typescript
interface NetworkInterface {
  name: string              // 网卡名称 (eth0, en0等)
  displayName: string       // 显示名称
  isActive: boolean         // 是否活跃
  ipAddress?: string        // IP地址
  mac?: string             // MAC地址
  speed?: number           // 网卡速率 (Mbps)
  stats: {
    rxBytes: number        // 累计接收字节数
    txBytes: number        // 累计发送字节数
    rxPackets: number      // 累计接收包数
    txPackets: number      // 累计发送包数
    errors: number         // 错误计数
  }
  lastUpdated: number      // 最后更新时间
}
```

**Validation Rules**:
- name: 非空字符串，符合系统网卡命名规范
- isActive: 布尔值
- speed: 正数或undefined
- stats.*: 非负整数
- lastUpdated: 有效时间戳

---

### UserSession (用户会话)
**Purpose**: 在线用户会话状态跟踪
**Lifecycle**: 心跳创建，超时自动清理

```typescript
interface UserSession {
  sessionId: string         // 唯一会话标识 (UUID)
  userId?: string          // 用户ID (如果已认证)
  userAgent: string        // 用户代理
  ipAddress: string        // 客户端IP
  connectedAt: number      // 连接时间戳
  lastHeartbeat: number    // 最后心跳时间戳
  isActive: boolean        // 会话是否活跃
  metadata?: {
    browserName?: string   // 浏览器名称
    os?: string           // 操作系统
    device?: string       // 设备类型
  }
}
```

**Validation Rules**:
- sessionId: 有效UUID格式
- ipAddress: 有效IP地址格式
- connectedAt, lastHeartbeat: 有效时间戳
- lastHeartbeat >= connectedAt
- isActive: 布尔值

**State Transitions**:
1. **Connected**: 初次心跳 → isActive = true
2. **Active**: 定期心跳更新 lastHeartbeat
3. **Inactive**: 超过30秒无心跳 → isActive = false
4. **Expired**: 超过5分钟无心跳 → 从内存清理

---

### DashboardConfig (仪表盘配置)
**Purpose**: 用户监控界面个性化设置
**Lifecycle**: 用户设置持久化，会话间保持

```typescript
interface DashboardConfig {
  userId: string           // 用户ID
  refreshInterval: number  // 刷新间隔 (ms, 默认1000)
  theme: 'light' | 'dark'  // 主题设置
  visibleMetrics: {
    cpu: boolean           // 是否显示CPU卡片
    memory: boolean        // 是否显示内存卡片
    network: boolean       // 是否显示网络卡片
    online: boolean        // 是否显示在线人数卡片
  }
  networkInterface?: string // 指定监控的网卡
  alerts: {
    cpuThreshold: number   // CPU告警阈值 (%)
    memoryThreshold: number // 内存告警阈值 (%)
    enabled: boolean       // 是否启用告警
  }
  lastModified: number     // 最后修改时间
}
```

**Validation Rules**:
- refreshInterval: 500-10000ms之间
- theme: 枚举值验证
- visibleMetrics.*: 布尔值
- alerts.cpuThreshold, memoryThreshold: 1-100之间
- lastModified: 有效时间戳

---

## Data Relationships

### ServerMetrics → NetworkInterface
- ServerMetrics.network.interface 对应 NetworkInterface.name
- 一对一关系，每次只监控一个网卡

### UserSession → DashboardConfig
- 通过userId关联
- 一对一关系，每用户一个配置

### DashboardConfig → NetworkInterface
- DashboardConfig.networkInterface 可选引用 NetworkInterface.name
- 多对一关系，多个用户可选择相同网卡

## Storage Strategy

### In-Memory Storage (当前版本)
```typescript
// 全局内存存储
const activeSessions = new Map<string, UserSession>()
const networkInterfaces = new Map<string, NetworkInterface>()
const userConfigs = new Map<string, DashboardConfig>()
```

### Future Redis Extension
```typescript
// Redis键设计
sessions:active -> Hash<sessionId, UserSession>
interfaces:stats -> Hash<interfaceName, NetworkInterface>
users:config:<userId> -> DashboardConfig
```

## Data Flow

### 实时监控数据流
1. SystemMonitor服务每秒调用systeminformation库
2. 获取CPU、内存、网络统计数据
3. 计算网络速率（基于字节数差值）
4. 统计活跃会话数量
5. 组装ServerMetrics对象
6. 通过SSE推送给所有连接的客户端

### 心跳数据流
1. 客户端每5秒发送心跳请求
2. PresenceTracker服务更新或创建UserSession
3. 更新lastHeartbeat时间戳
4. 定时清理过期会话（每30秒运行一次）

### 配置数据流
1. 用户修改仪表盘设置
2. DashboardConfig更新或创建
3. 影响SSE推送的数据筛选
4. 影响网卡监控选择