import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'

export interface UserSession {
  userId: string
  role: 'viewer' | 'editor' | 'admin'
  uin?: string
}

export interface AuthenticatedRequest extends NextRequest {
  user: UserSession
}

export async function authenticateUser(request: NextRequest): Promise<UserSession | null> {
  try {
    const cookieStore = cookies()
    const token = cookieStore.get('auth-token')?.value

    if (!token) {
      return null
    }

    const JWT_SECRET = process.env.JWT_SECRET
    if (!JWT_SECRET) {
      throw new Error('JWT_SECRET 环境变量未配置')
    }

    const decoded = jwt.verify(token, JWT_SECRET) as any

    return {
      userId: decoded.userId,
      role: decoded.role,
      uin: decoded.uin
    }
  } catch (error) {
    return null
  }
}

export function requireAuth(minRole: 'viewer' | 'editor' | 'admin' = 'viewer') {
  return async function(request: NextRequest): Promise<UserSession> {
    const user = await authenticateUser(request)

    if (!user) {
      throw new Error('未授权访问')
    }

    if (!hasPermission(user.role, minRole)) {
      throw new Error('权限不足')
    }

    return user
  }
}

export function hasPermission(userRole: string, requiredRole: string): boolean {
  const roles = ['viewer', 'editor', 'admin']
  const userRoleIndex = roles.indexOf(userRole)
  const requiredRoleIndex = roles.indexOf(requiredRole)

  return userRoleIndex >= requiredRoleIndex
}

export function canAccessRecord(user: UserSession, recordUin: string): boolean {
  if (user.role === 'admin' || user.role === 'editor') {
    return true
  }

  if (user.role === 'viewer') {
    return user.uin === recordUin
  }

  return false
}

export function filterSensitiveFields(data: any, userRole: string): any {
  if (userRole === 'admin') {
    return data
  }

  const sensitiveFields = ['money', 'speclEffect', 'secPwdStatus']

  if (Array.isArray(data)) {
    return data.map(item => {
      const filtered = { ...item }
      if (userRole !== 'admin') {
        sensitiveFields.forEach(field => {
          if (field in filtered) {
            delete filtered[field]
          }
        })
      }
      return filtered
    })
  }

  const filtered = { ...data }
  if (userRole !== 'admin') {
    sensitiveFields.forEach(field => {
      if (field in filtered) {
        delete filtered[field]
      }
    })
  }

  return filtered
}