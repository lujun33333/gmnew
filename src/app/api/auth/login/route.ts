import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { API_RESPONSES } from '@/lib/constants'

const LoginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空')
})

const DEMO_USERS = [
  {
    id: 'admin-001',
    username: 'admin',
    password: '$2a$12$oYG1mgd5PC7J9Q0Zgzryw.CXvx0Kh1ynD5V7TLJ9E5cLwMhBzujSK',
    role: 'admin' as const,
    uin: null
  },
  {
    id: 'editor-001',
    username: 'editor',
    password: '$2a$12$oYG1mgd5PC7J9Q0Zgzryw.CXvx0Kh1ynD5V7TLJ9E5cLwMhBzujSK',
    role: 'editor' as const,
    uin: null
  },
  {
    id: 'viewer-001',
    username: 'viewer',
    password: '$2a$12$oYG1mgd5PC7J9Q0Zgzryw.CXvx0Kh1ynD5V7TLJ9E5cLwMhBzujSK',
    role: 'viewer' as const,
    uin: '123456789'
  }
]

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { username, password } = LoginSchema.parse(body)

    const user = DEMO_USERS.find(u => u.username === username)
    if (!user) {
      return NextResponse.json({
        ...API_RESPONSES.UNAUTHORIZED,
        message: '用户名或密码错误'
      }, { status: 401 })
    }

    const isValidPassword = await bcrypt.compare(password, user.password)
    if (!isValidPassword) {
      return NextResponse.json({
        ...API_RESPONSES.UNAUTHORIZED,
        message: '用户名或密码错误'
      }, { status: 401 })
    }

    const JWT_SECRET = process.env.JWT_SECRET
    if (!JWT_SECRET) {
      throw new Error('JWT_SECRET 环境变量未配置')
    }

    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        role: user.role,
        uin: user.uin
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    )

    const cookieStore = cookies()
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 86400
    })

    return NextResponse.json({
      ...API_RESPONSES.SUCCESS,
      data: {
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          uin: user.uin
        }
      }
    })
  } catch (error) {
    console.error('登录失败:', error)

    return NextResponse.json({
      ...API_RESPONSES.VALIDATION_ERROR,
      message: error instanceof Error ? error.message : '登录失败'
    }, { status: 422 })
  }
}

export async function DELETE() {
  try {
    const cookieStore = cookies()
    cookieStore.delete('auth-token')

    return NextResponse.json(API_RESPONSES.SUCCESS)
  } catch (error) {
    console.error('登出失败:', error)

    return NextResponse.json(API_RESPONSES.INTERNAL_ERROR, { status: 500 })
  }
}