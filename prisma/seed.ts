import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // 清空现有数据
  await prisma.gmAudit.deleteMany()
  await prisma.baseinfo.deleteMany()

  console.log('开始创建测试数据...')

  // 创建测试玩家数据
  const testPlayers = await prisma.baseinfo.createMany({
    data: [
      {
        nickname: '测试玩家001',
        gender: 0,
        experience: 1500,
        superMoney: BigInt(100000),
        money: 50000,
        curHonor: 120,
        charm: 88,
        danceExp: 2500,
        coupons: 5,
        regTime: Math.floor(Date.now() / 1000) - 86400 * 30, // 30天前注册
        signature: '这是一个测试玩家',
        qq: '123456789',
        secPwdStatus: 1,
        speclEffect: 0,
      },
      {
        nickname: '测试玩家002',
        gender: 1,
        experience: 3200,
        superMoney: BigInt(250000),
        money: 75000,
        curHonor: 280,
        charm: 156,
        danceExp: 5800,
        coupons: 12,
        regTime: Math.floor(Date.now() / 1000) - 86400 * 15, // 15天前注册
        signature: '热爱舞蹈的玩家',
        qq: '987654321',
        secPwdStatus: 0,
        speclEffect: 1,
      },
      {
        nickname: '新手玩家',
        gender: 0,
        experience: 100,
        superMoney: BigInt(0),
        money: 30, // 默认金币
        curHonor: 10,
        charm: 5,
        danceExp: 50,
        coupons: 0,
        regTime: Math.floor(Date.now() / 1000) - 86400 * 3, // 3天前注册
        signature: null,
        qq: null,
        secPwdStatus: 0,
        speclEffect: 0,
      },
    ],
  })

  console.log(`✅ 创建了 ${testPlayers.count} 个测试玩家`)

  // 获取第一个玩家创建审计记录示例
  const firstPlayer = await prisma.baseinfo.findFirst()
  if (firstPlayer) {
    await prisma.gmAudit.create({
      data: {
        operatorId: 'system',
        role: 'admin',
        action: 'CREATE',
        module: 'baseinfo',
        targetUin: firstPlayer.uin,
        reason: '系统初始化测试数据',
        beforeJson: {},
        afterJson: JSON.parse(JSON.stringify(firstPlayer)),
        rollbackSql: `DELETE FROM baseinfo WHERE uin = ${firstPlayer.uin}`,
        idempotencyKey: `system-init-${Date.now()}`,
        ip: '127.0.0.1',
        userAgent: 'Prisma Seed Script',
      },
    })

    console.log(`✅ 为玩家 ${firstPlayer.nickname} 创建了审计记录`)
  }

  console.log('🎉 测试数据创建完成!')
}

main()
  .catch((e) => {
    console.error('❌ 种子数据创建失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })