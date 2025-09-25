/**
 * 系统监控服务
 * 负责获取CPU、内存、网络等系统指标
 */

import * as si from 'systeminformation'
import type { ServerMetrics, NetworkInterface } from '@/types/dashboard'
import { presenceTrackerService } from './presence-tracker'

class SystemMonitorService {
  private networkInterface: string | null = null
  private previousNetworkStats: Map<string, { rx: number, tx: number, timestamp: number }> = new Map()
  private cache: { metrics?: ServerMetrics, timestamp?: number } = {}
  private cacheTimeout = 500 // 500ms缓存

  constructor() {
    // 从环境变量获取指定网卡，如：NET_IFACE=eth0
    this.networkInterface = process.env.NET_IFACE || null
  }

  /**
   * 获取实时系统指标
   * @returns Promise<ServerMetrics>
   */
  async getSystemMetrics(): Promise<ServerMetrics> {
    const now = Date.now()

    // 检查缓存
    if (this.cache.metrics && this.cache.timestamp && (now - this.cache.timestamp) < this.cacheTimeout) {
      // 更新在线人数（实时）
      this.cache.metrics.online = presenceTrackerService.getOnlineCount()
      this.cache.metrics.timestamp = now
      return this.cache.metrics
    }

    try {
      // 并行获取所有指标
      const [cpuData, memoryData, networkData] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        this.getNetworkStats()
      ])

      const metrics: ServerMetrics = {
        timestamp: now,
        cpu: {
          usage: Math.round(cpuData.currentLoad * 100) / 100,
          cores: cpuData.cpus?.length || 1,
          temperature: cpuData.cpus?.[0]?.temperature || undefined
        },
        memory: {
          total: memoryData.total,
          used: memoryData.used,
          free: memoryData.free,
          percentage: Math.round((memoryData.used / memoryData.total) * 100 * 100) / 100
        },
        network: {
          interface: networkData.interface,
          upload: networkData.upload,
          download: networkData.download,
          totalRx: networkData.totalRx,
          totalTx: networkData.totalTx
        },
        online: presenceTrackerService.getOnlineCount()
      }

      // 更新缓存
      this.cache = { metrics, timestamp: now }

      return metrics
    } catch (error) {
      console.error('获取系统指标失败:', error)
      throw new Error('无法获取系统指标')
    }
  }

  /**
   * 获取网络统计信息
   * @returns Promise<{ interface: string, upload: number, download: number, totalRx: number, totalTx: number }>
   */
  private async getNetworkStats(): Promise<{
    interface: string
    upload: number
    download: number
    totalRx: number
    totalTx: number
  }> {
    const interfaces = await si.networkInterfaces()

    // 选择网卡：指定的网卡 > 默认网卡 > 第一个活跃的网卡
    let targetInterface = interfaces.find(iface =>
      this.networkInterface && iface.iface === this.networkInterface
    )

    if (!targetInterface) {
      targetInterface = interfaces.find(iface => iface.default) ||
                      interfaces.find(iface =>
                        iface.internal === false &&
                        iface.ip4 &&
                        iface.ip4 !== '127.0.0.1'
                      ) ||
                      interfaces[0]
    }

    if (!targetInterface) {
      return {
        interface: 'N/A',
        upload: 0,
        download: 0,
        totalRx: 0,
        totalTx: 0
      }
    }

    // 获取网络流量统计
    const networkStats = await si.networkStats(targetInterface.iface)
    const stats = networkStats[0] || networkStats

    const speed = await this.calculateNetworkSpeed(
      targetInterface.iface,
      stats.rx_bytes || 0,
      stats.tx_bytes || 0
    )

    return {
      interface: targetInterface.iface,
      upload: speed.upload,
      download: speed.download,
      totalRx: stats.rx_bytes || 0,
      totalTx: stats.tx_bytes || 0
    }
  }

  /**
   * 计算网络速率（基于字节数差值）
   * @param interfaceName 网卡名称
   * @param currentRx 当前接收字节数
   * @param currentTx 当前发送字节数
   * @returns Promise<{ upload: number, download: number }>
   */
  private async calculateNetworkSpeed(
    interfaceName: string,
    currentRx: number,
    currentTx: number
  ): Promise<{ upload: number, download: number }> {
    const now = Date.now()
    const previous = this.previousNetworkStats.get(interfaceName)

    if (previous) {
      const timeDiff = (now - previous.timestamp) / 1000 // 秒
      const rxDiff = currentRx - previous.rx
      const txDiff = currentTx - previous.tx

      if (timeDiff > 0) {
        // 计算速率 (bytes/s 转 Mbps)
        const downloadSpeed = Math.round((rxDiff / timeDiff) * 8 / 1024 / 1024 * 100) / 100
        const uploadSpeed = Math.round((txDiff / timeDiff) * 8 / 1024 / 1024 * 100) / 100

        // 更新历史数据
        this.previousNetworkStats.set(interfaceName, {
          rx: currentRx,
          tx: currentTx,
          timestamp: now
        })

        return {
          upload: Math.max(0, uploadSpeed),
          download: Math.max(0, downloadSpeed)
        }
      }
    }

    // 首次调用或时间差异常，记录当前值
    this.previousNetworkStats.set(interfaceName, {
      rx: currentRx,
      tx: currentTx,
      timestamp: now
    })

    return { upload: 0, download: 0 }
  }

  /**
   * 获取所有网络接口信息
   * @returns Promise<NetworkInterface[]>
   */
  async getNetworkInterfaces(): Promise<NetworkInterface[]> {
    try {
      const interfaces = await si.networkInterfaces()
      const networkStats = await si.networkStats()

      return interfaces.map(iface => {
        const stats = networkStats.find(stat => stat.iface === iface.iface) || {
          rx_bytes: 0,
          tx_bytes: 0,
          rx_packets: 0,
          tx_packets: 0,
          rx_errors: 0,
          tx_errors: 0
        }

        return {
          name: iface.iface,
          displayName: iface.ifaceName || iface.iface,
          isActive: !iface.internal && !!iface.ip4,
          ipAddress: iface.ip4,
          mac: iface.mac,
          speed: iface.speed || undefined,
          stats: {
            rxBytes: stats.rx_bytes || 0,
            txBytes: stats.tx_bytes || 0,
            rxPackets: stats.rx_packets || 0,
            txPackets: stats.tx_packets || 0,
            errors: (stats.rx_errors || 0) + (stats.tx_errors || 0)
          },
          lastUpdated: Date.now()
        }
      })
    } catch (error) {
      console.error('获取网络接口失败:', error)
      return []
    }
  }

  /**
   * 设置监控的网络接口
   * @param interfaceName 网卡名称
   */
  setNetworkInterface(interfaceName: string): void {
    this.networkInterface = interfaceName
    // 清除缓存，强制重新获取
    this.cache = {}
  }

  /**
   * 获取当前监控的网络接口名称
   * @returns string | null
   */
  getCurrentNetworkInterface(): string | null {
    return this.networkInterface
  }

  /**
   * 清除缓存
   */
  clearCache(): void {
    this.cache = {}
  }
}

// 单例实例
export const systemMonitorService = new SystemMonitorService()

export default SystemMonitorService