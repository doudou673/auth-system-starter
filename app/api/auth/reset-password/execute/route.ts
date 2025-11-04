import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { user, account } from '@/db/schema/auth';
import { createHash, randomBytes } from 'crypto';
import { auth } from '@/lib/auth';

// 密码重置验证schema
const resetPasswordSchema = z.object({
  token: z.string().min(1, '重置令牌不能为空'),
  password: z.string()
    .min(9, '密码至少需要9个字符')
    .regex(/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      '密码必须包含字母、数字和特殊符号'),
});

// 生成令牌的哈希值
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// 密码哈希函数（简单实现，生产环境应使用更安全的方法）
function hashPassword(password: string): string {
  return createHash('sha256').update(password + 'salt').digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    // 查找具有有效重置令牌的用户
    const hashedToken = hashToken(token);
    const currentTime = new Date();

    const usersWithResetToken = await db.select()
      .from(user)
      .where(eq(user.passwordResetToken, hashedToken))
      .limit(1);

    if (usersWithResetToken.length === 0) {
      return NextResponse.json(
        { error: '无效或已过期的重置令牌' },
        { status: 400 }
      );
    }

    const resetUser = usersWithResetToken[0];

    // 检查令牌是否过期
    if (!resetUser.passwordResetExpires || resetUser.passwordResetExpires < currentTime) {
      // 清除过期的令牌
      await db.update(user)
        .set({
          passwordResetToken: null,
          passwordResetExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(user.id, resetUser.id));

      return NextResponse.json(
        { error: '重置令牌已过期，请重新申请密码重置' },
        { status: 400 }
      );
    }

    // 检查账户表中是否有该用户的密码记录
    const userAccount = await db.select()
      .from(account)
      .where(eq(account.userId, resetUser.id))
      .limit(1);

    const hashedPassword = hashPassword(password);

    if (userAccount.length > 0) {
      // 更新现有账户的密码
      await db.update(account)
        .set({
          password: hashedPassword,
          updatedAt: new Date(),
        })
        .where(eq(account.userId, resetUser.id));
    } else {
      // 如果没有账户记录，创建一个（这种情况理论上不应该发生）
      await db.insert(account)
        .values({
          id: randomBytes(16).toString('hex'),
          accountId: resetUser.id,
          providerId: 'credential',
          userId: resetUser.id,
          password: hashedPassword,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
    }

    // 清除重置令牌
    await db.update(user)
      .set({
        passwordResetToken: null,
        passwordResetExpires: null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, resetUser.id));

    return NextResponse.json({
      success: true,
      message: '密码已成功重置，请使用新密码登录。'
    });

  } catch (error) {
    console.error('Password reset execution error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: '输入数据无效',
          details: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '服务器内部错误，请稍后再试' },
      { status: 500 }
    );
  }
}