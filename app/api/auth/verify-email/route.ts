import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { user, verification } from '@/db/schema/auth';
import { getEmailService } from '@/lib/email';
import { randomBytes, createHash } from 'crypto';

// 邮箱验证请求schema
const verifyEmailRequestSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
});

// 邮箱验证执行schema
const verifyEmailSchema = z.object({
  token: z.string().min(1, '验证令牌不能为空'),
});

// 生成验证令牌
function generateVerificationToken(): string {
  return randomBytes(32).toString('hex');
}

// 生成令牌的哈希值
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// 处理POST请求
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 检查是请求发送验证邮件还是验证邮箱
    if (body.action === 'send-verification') {
      return await handleSendVerification(body);
    } else if (body.action === 'verify-email') {
      return await handleVerifyEmail(body);
    } else {
      return NextResponse.json(
        { error: '无效的操作类型' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Email verification error:', error);
    return NextResponse.json(
      { error: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * 处理发送验证邮件请求
 */
async function handleSendVerification(body: unknown) {
  try {
    const { email } = verifyEmailRequestSchema.parse(body);

    // 查找用户
    const existingUser = await db.select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (existingUser.length === 0) {
      // 为了安全，即使用户不存在也返回成功消息
      return NextResponse.json({
        success: true,
        message: '如果该邮箱地址存在于我们的系统中，您将收到验证邮件。'
      });
    }

    const currentUser = existingUser[0];

    // 如果邮箱已经验证过
    if (currentUser.emailVerified) {
      return NextResponse.json({
        success: true,
        message: '您的邮箱已经验证过了。'
      });
    }

    // 生成验证令牌
    const verificationToken = generateVerificationToken();
    const hashedToken = hashToken(verificationToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期

    // 将验证令牌存储到verification表
    await db.insert(verification)
      .values({
        id: randomBytes(16).toString('hex'),
        identifier: email,
        value: hashedToken,
        expiresAt,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

    // 发送验证邮件
    try {
      const emailService = getEmailService();
      await emailService.sendEmailVerificationEmail(
        email,
        verificationToken,
        currentUser.name || undefined
      );
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      return NextResponse.json(
        { error: '发送验证邮件失败，请稍后再试' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '验证邮件已发送，请检查您的邮箱。'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '输入数据无效', details: error.errors },
        { status: 400 }
      );
    }
    throw error;
  }
}

/**
 * 处理邮箱验证
 */
async function handleVerifyEmail(body: unknown) {
  try {
    const { token } = verifyEmailSchema.parse(body);
    const hashedToken = hashToken(token);
    const currentTime = new Date();

    // 查找有效的验证令牌
    const verificationRecords = await db.select()
      .from(verification)
      .where(eq(verification.value, hashedToken))
      .limit(1);

    if (verificationRecords.length === 0) {
      return NextResponse.json(
        { error: '无效的验证令牌' },
        { status: 400 }
      );
    }

    const verificationRecord = verificationRecords[0];

    // 检查令牌是否过期
    if (verificationRecord.expiresAt < currentTime) {
      // 删除过期的令牌
      await db.delete(verification)
        .where(eq(verification.id, verificationRecord.id));

      return NextResponse.json(
        { error: '验证令牌已过期，请重新申请验证邮件' },
        { status: 400 }
      );
    }

    // 更新用户的邮箱验证状态
    await db.update(user)
      .set({
        emailVerified: currentTime,
        updatedAt: new Date(),
      })
      .where(eq(user.email, verificationRecord.identifier));

    // 删除已使用的验证令牌
    await db.delete(verification)
      .where(eq(verification.id, verificationRecord.id));

    return NextResponse.json({
      success: true,
      message: '邮箱验证成功！'
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: '输入数据无效', details: error.errors },
        { status: 400 }
      );
    }
    throw error;
  }
}