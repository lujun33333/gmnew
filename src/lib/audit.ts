import { db } from './db'
import { UserSession } from './rbac'
import { serializeBigInt } from './utils/bigint'

export interface AuditOptions {
  operationType: 'CREATE' | 'UPDATE' | 'DELETE'
  tableName: string
  recordId: string | bigint
  reason: string
  beforeData?: any
  afterData?: any
  user: UserSession
}

export async function auditWrite<T>(
  operation: () => Promise<T>,
  options: AuditOptions
): Promise<T> {
  const startTime = Date.now()

  try {
    const result = await operation()

    const auditData = {
      id: generateAuditId(),
      operationType: options.operationType,
      tableName: options.tableName,
      recordId: options.recordId.toString(),
      userId: options.user.userId,
      userRole: options.user.role,
      reason: options.reason,
      beforeData: options.beforeData ? JSON.stringify(serializeBigInt(options.beforeData)) : null,
      afterData: options.afterData ? JSON.stringify(serializeBigInt(options.afterData)) : null,
      rollbackSql: generateRollbackSql(options),
      executionTime: Date.now() - startTime,
      success: true,
      errorMessage: null,
      operationTime: new Date()
    }

    await db.gmAudit.create({ data: auditData })

    return result
  } catch (error) {
    const auditData = {
      id: generateAuditId(),
      operationType: options.operationType,
      tableName: options.tableName,
      recordId: options.recordId.toString(),
      userId: options.user.userId,
      userRole: options.user.role,
      reason: options.reason,
      beforeData: options.beforeData ? JSON.stringify(serializeBigInt(options.beforeData)) : null,
      afterData: options.afterData ? JSON.stringify(serializeBigInt(options.afterData)) : null,
      rollbackSql: null,
      executionTime: Date.now() - startTime,
      success: false,
      errorMessage: error instanceof Error ? error.message : String(error),
      operationTime: new Date()
    }

    await db.gmAudit.create({ data: auditData })

    throw error
  }
}

function generateAuditId(): string {
  const timestamp = Date.now()
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `AU${timestamp}${random}`
}

function generateRollbackSql(options: AuditOptions): string | null {
  try {
    switch (options.operationType) {
      case 'CREATE':
        return `DELETE FROM ${options.tableName} WHERE id = '${options.recordId}';`

      case 'UPDATE':
        if (!options.beforeData) return null

        const updateFields = Object.entries(options.beforeData)
          .filter(([key]) => key !== 'id' && key !== 'regTime' && key !== 'version')
          .map(([key, value]) => {
            if (value === null) return `${key} = NULL`
            if (typeof value === 'string') return `${key} = '${value.replace(/'/g, "''")}'`
            return `${key} = ${value}`
          })
          .join(', ')

        return updateFields
          ? `UPDATE ${options.tableName} SET ${updateFields} WHERE id = '${options.recordId}';`
          : null

      case 'DELETE':
        if (!options.beforeData) return null

        const insertFields = Object.keys(options.beforeData).join(', ')
        const insertValues = Object.values(options.beforeData)
          .map(value => {
            if (value === null) return 'NULL'
            if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`
            return String(value)
          })
          .join(', ')

        return `INSERT INTO ${options.tableName} (${insertFields}) VALUES (${insertValues});`

      default:
        return null
    }
  } catch (error) {
    console.error('生成回滚SQL失败:', error)
    return null
  }
}

export async function getAuditHistory(recordId: string, limit: number = 50) {
  const audits = await db.gmAudit.findMany({
    where: {
      recordId: recordId
    },
    orderBy: {
      operationTime: 'desc'
    },
    take: limit
  })

  return audits.map(audit => ({
    ...audit,
    beforeData: audit.beforeData ? JSON.parse(audit.beforeData) : null,
    afterData: audit.afterData ? JSON.parse(audit.afterData) : null
  }))
}

export async function cleanupOldAudits(): Promise<number> {
  const retentionDays = parseInt(process.env.AUDIT_RETENTION_DAYS ?? '90')
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays)

  const result = await db.gmAudit.deleteMany({
    where: {
      operationTime: {
        lt: cutoffDate
      }
    }
  })

  return result.count
}