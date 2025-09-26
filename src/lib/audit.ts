import { db } from './db'
import { UserSession } from './rbac'
import { serializeBigInt } from './utils/bigint'
import { NextRequest } from 'next/server'
import { v4 as uuidv4 } from 'uuid'

export interface AuditOptions {
  operationType: 'CREATE' | 'UPDATE' | 'DELETE'
  tableName: string
  recordId: string | bigint
  reason: string
  beforeData?: any
  afterData?: any
  user: UserSession
  idempotencyKey?: string
  request?: NextRequest
}

export async function auditWrite<T>(
  operation: () => Promise<T>,
  options: AuditOptions
): Promise<T> {
  // 直接执行操作，不记录审计日志
  // 因为数据库中没有审计日志表
  console.log(`审计日志已禁用 - 操作: ${options.operationType}, 表: ${options.tableName}, 记录ID: ${options.recordId}`)
  return operation()
}

// 这些函数暂时不使用，因为没有审计日志表

/**
 * 获取审计历史记录 - 已禁用
 */
export async function getAuditHistory(params: {
  tableName?: string
  recordId?: string
  userId?: string
  limit?: number
}) {
  // 返回空数组，因为没有审计日志表
  return []
}

/**
 * 清理过期审计日志 - 已禁用
 */
export async function cleanupOldAudits(): Promise<number> {
  // 返回0，因为没有审计日志表
  return 0
}

/**
 * 检查幂等键是否已存在
 * 临时简化实现，直接返回false，避免查询不存在的auditLog表
 */
export async function checkIdempotency(idempotencyKey: string): Promise<boolean> {
  // 临时实现：直接返回false，表示没有重复操作
  // TODO: 后续可以使用Redis或其他方式实现幂等性检查
  return false
}

/**
 * 专门用于道具管理的审计函数
 * 注意：当前禁用审计日志功能，因为数据库中没有对应的审计表
 */
export async function auditItemOperation<T>(
  operation: () => Promise<T>,
  params: {
    operationType: 'CREATE' | 'UPDATE' | 'DELETE'
    recordId: number
    reason: string
    beforeData?: any
    afterData?: any
    user: UserSession
    idempotencyKey: string
    request?: NextRequest
  }
): Promise<T> {
  // 直接执行操作，不记录审计日志
  // 因为数据库中没有审计日志表 (auditLog 或 gm_audit)
  return operation()
}