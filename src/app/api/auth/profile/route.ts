import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/rbac'
import { API_RESPONSES } from '@/lib/constants'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth('viewer')(request)

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: {
        user: {
          userId: user.userId,
          role: user.role,
          uin: user.uin
        }
      }
    })
  } catch (error) {
    console.error('获取用户信息失败:', error)

    if (error instanceof Error) {
      if (error.message === '未授权访问') {
        return NextResponse.json(API_RESPONSES.UNAUTHORIZED, { status: 401 })
      }
    }

    return NextResponse.json(API_RESPONSES.INTERNAL_ERROR, { status: 500 })
  }
}