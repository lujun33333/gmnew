/**
 * 在线状态跟踪服务
 * 负责管理用户会话和在线人数统计
 */

import type { UserSession } from '@/types/dashboard'

// 解析User-Agent字符串的简单工具
interface ParsedUserAgent {
  browserName?: string
  os?: string
  device?: string
}

class PresenceTrackerService {
  // 内存Map存储活跃会话
  private activeSessions = new Map<string, UserSession>()

  // 清理任务定时器
  private cleanupTimer: NodeJS.Timeout | null = null

  // 会话超时时间 (30秒)
  private readonly SESSION_TIMEOUT = 30 * 1000

  constructor() {
    this.startCleanupTimer()
  }

  /**
   * 更新或创建用户会话心跳
   * @param sessionId 会话ID (UUID)
   * @param userAgent 用户代理
   * @param ipAddress 客户端IP
   * @param userId 用户ID（可选）
   * @returns Promise<UserSession>
   */
  async updateHeartbeat(
    sessionId: string,
    userAgent: string,
    ipAddress: string,
    userId?: string
  ): Promise<UserSession> {
    // 验证会话ID格式
    if (!this.isValidUUID(sessionId)) {
      throw new Error('无效的会话标识符格式')
    }

    const now = Date.now()
    const existingSession = this.activeSessions.get(sessionId)

    if (existingSession) {
      // 更新现有会话的心跳时间
      existingSession.lastHeartbeat = now
      existingSession.isActive = true

      // 更新用户ID（如果提供）
      if (userId) {
        existingSession.userId = userId
      }

      this.activeSessions.set(sessionId, existingSession)
      return existingSession
    } else {
      // 创建新会话
      const parsedUA = this.parseUserAgent(userAgent)

      const newSession: UserSession = {
        sessionId,
        userId,
        userAgent,
        ipAddress,
        connectedAt: now,
        lastHeartbeat: now,
        isActive: true,
        metadata: {
          browserName: parsedUA.browserName,
          os: parsedUA.os,
          device: parsedUA.device
        }
      }

      this.activeSessions.set(sessionId, newSession)
      return newSession
    }
  }

  /**
   * 获取当前在线人数
   * @returns number
   */
  getOnlineCount(): number {
    this.cleanupExpiredSessions() // 清理过期会话
    return this.activeSessions.size
  }

  /**
   * 获取指定会话信息
   * @param sessionId 会话ID
   * @returns UserSession | undefined
   */
  getSession(sessionId: string): UserSession | undefined {
    return this.activeSessions.get(sessionId)
  }

  /**
   * 获取所有活跃会话
   * @returns UserSession[]
   */
  getAllActiveSessions(): UserSession[] {
    this.cleanupExpiredSessions() // 清理过期会话
    return Array.from(this.activeSessions.values())
  }

  /**
   * 手动清理过期会话
   * @param timeoutMs 过期时间（毫秒，默认30秒）
   */
  cleanupExpiredSessions(timeoutMs: number = this.SESSION_TIMEOUT): void {
    const now = Date.now()
    const expiredSessions: string[] = []

    for (const [sessionId, session] of this.activeSessions) {
      if (now - session.lastHeartbeat > timeoutMs) {
        expiredSessions.push(sessionId)
      }
    }

    // 删除过期会话
    expiredSessions.forEach(sessionId => {
      this.activeSessions.delete(sessionId)
    })

    if (expiredSessions.length > 0) {
      console.log(`清理了 ${expiredSessions.length} 个过期会话`)
    }
  }

  /**
   * 启动定时清理任务
   */
  private startCleanupTimer(): void {
    // 每30秒清理一次过期会话
    this.cleanupTimer = setInterval(() => {
      this.cleanupExpiredSessions()
    }, 30 * 1000)
  }

  /**
   * 停止定时清理任务
   */
  stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  /**
   * 验证UUID格式
   * @param uuid 待验证的字符串
   * @returns boolean
   */
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(uuid)
  }

  /**
   * 解析User-Agent字符串
   * @param userAgent 用户代理字符串
   * @returns ParsedUserAgent
   */
  private parseUserAgent(userAgent: string): ParsedUserAgent {
    const result: ParsedUserAgent = {}

    // 检测浏览器
    if (userAgent.includes('Chrome/')) {
      result.browserName = 'Chrome'
    } else if (userAgent.includes('Firefox/')) {
      result.browserName = 'Firefox'
    } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome')) {
      result.browserName = 'Safari'
    } else if (userAgent.includes('Edge/')) {
      result.browserName = 'Edge'
    } else {
      result.browserName = 'Unknown'
    }

    // 检测操作系统
    if (userAgent.includes('Windows')) {
      result.os = 'Windows'
    } else if (userAgent.includes('Mac OS')) {
      result.os = 'macOS'
    } else if (userAgent.includes('Linux')) {
      result.os = 'Linux'
    } else if (userAgent.includes('Android')) {
      result.os = 'Android'
    } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
      result.os = 'iOS'
    } else {
      result.os = 'Unknown'
    }

    // 检测设备类型
    if (userAgent.includes('Mobile') || userAgent.includes('Android')) {
      result.device = 'Mobile'
    } else if (userAgent.includes('iPad')) {
      result.device = 'Tablet'
    } else {
      result.device = 'Desktop'
    }

    return result
  }

  /**
   * 获取在线状态统计
   * @returns 统计信息
   */
  getStats() {
    const sessions = this.getAllActiveSessions()
    const stats = {
      totalSessions: sessions.length,
      browsers: {} as Record<string, number>,
      os: {} as Record<string, number>,
      devices: {} as Record<string, number>
    }

    sessions.forEach(session => {
      const browser = session.metadata?.browserName || 'Unknown'
      const os = session.metadata?.os || 'Unknown'
      const device = session.metadata?.device || 'Unknown'

      stats.browsers[browser] = (stats.browsers[browser] || 0) + 1
      stats.os[os] = (stats.os[os] || 0) + 1
      stats.devices[device] = (stats.devices[device] || 0) + 1
    })

    return stats
  }
}

// 单例实例
export const presenceTrackerService = new PresenceTrackerService()

export default PresenceTrackerService