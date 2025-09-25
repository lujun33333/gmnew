/**
 * 仪表盘实时监控类型定义
 * 基于 specs/002-cpu-what-why/data-model.md
 */

// =============================================================================
// 服务器指标类型
// =============================================================================

export interface ServerMetrics {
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

// =============================================================================
// 网络接口类型
// =============================================================================

export interface NetworkInterface {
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

// =============================================================================
// 用户会话类型
// =============================================================================

export interface UserSession {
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

// =============================================================================
// 仪表盘配置类型
// =============================================================================

export interface DashboardConfig {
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

// =============================================================================
// API响应类型
// =============================================================================

export interface ApiResponse<T = any> {
  code: number
  message: string
  data?: T
}

export interface ErrorResponse {
  code: number
  message: string
}

// SSE相关类型
export interface SSEData {
  type: 'metrics' | 'error' | 'heartbeat'
  data: ServerMetrics | { message: string }
  timestamp: number
}

// 心跳响应类型
export interface HeartbeatResponse {
  sessionId: string
  lastHeartbeat: number
  isActive: boolean
  onlineCount: number
}

// 概览统计类型
export interface SummaryData {
  todayRegistrations: number
  onlineCount: number
  systemUptime: number
  peakOnline: number
  totalUsers: number
  systemLoad: number
  lastUpdated: number
}

// 测速相关类型
export interface SpeedTestRecord {
  timestamp: number
  downloadSpeed: number
  testSize: string
  duration: number
  clientIp: string
}

export interface SpeedStatsData {
  recentTests: SpeedTestRecord[]
  averageSpeed: number
  peakSpeed?: number
  minSpeed?: number
  testCount: number
}

// =============================================================================
// 组件Props类型
// =============================================================================

export interface MetricCardProps {
  title: string
  value: string | number
  unit?: string
  trend?: 'up' | 'down' | 'stable'
  status?: 'normal' | 'warning' | 'error'
  loading?: boolean
}

export interface ConnectionStatus {
  status: 'connecting' | 'connected' | 'disconnected' | 'reconnecting'
  lastUpdate?: number
  error?: string
}

// =============================================================================
// 工具类型
// =============================================================================

export type NetworkSpeedUnit = 'Mbps' | 'Kbps' | 'Gbps'
export type MemoryUnit = 'B' | 'KB' | 'MB' | 'GB'
export type TestSize = '1MB' | '5MB' | '10MB'

// 验证函数类型
export type ValidatorFn<T> = (value: T) => boolean

// 格式化函数类型
export type FormatterFn<T, U = string> = (value: T) => U