import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { user } from '@/db/schema/auth';
import { getEmailService } from '@/lib/email';
import { randomBytes, createHash } from 'crypto';

// 请求验证schema
const requestResetSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
});

// 速率限制存储（生产环境应使用Redis等）
const rateLimitStore = new Map<string, { count: number; lastRequest: number }>();

// 速率限制检查
function checkRateLimit(email: string, maxRequests = 3, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const key = email.toLowerCase();
  const record = rateLimitStore.get(key);

  if (!record || now - record.lastRequest > windowMs) {
    rateLimitStore.set(key, { count: 1, lastRequest: now });
    return true;
  }

  if (record.count >= maxRequests) {
    return false;
  }

  record.count++;
  record.lastRequest = now;
  return true;
}

// 生成安全的重置令牌
function generateResetToken(): string {
  return randomBytes(32).toString('hex');
}

// 生成令牌的哈希值
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = requestResetSchema.parse(body);

    // 速率限制检查
    if (!checkRateLimit(email)) {
      return NextResponse.json(
        { error: '请求过于频繁，请15分钟后再试' },
        { status: 429 }
      );
    }

    // 查找用户 - 为了安全，即使用户不存在也继续执行流程
    const existingUser = await db.select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    // 只有当用户存在时才生成令牌和发送邮件
    if (existingUser.length > 0) {
      const resetToken = generateResetToken();
      const hashedToken = hashToken(resetToken);
      const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2小时后过期

      // 更新用户的重置令牌和过期时间
      await db.update(user)
        .set({
          passwordResetToken: hashedToken,
          passwordResetExpires: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(user.email, email));

      // 发送重置邮件
      try {
        const emailService = getEmailService();
        await emailService.sendPasswordResetEmail(
          email,
          resetToken,
          existingUser[0].name || undefined
        );
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
        // 邮件发送失败不应该暴露给用户
      }
    }

    // 无论用户是否存在都返回相同的成功消息
    return NextResponse.json({
      success: true,
      message: '如果该邮箱地址存在于我们的系统中，您将收到密码重置邮件。'
    });

  } catch (error) {
    console.error('Password reset request error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '输入数据无效', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: '服务器内部错误，请稍后再试' },
      { status: 500 }
    );
  }
}