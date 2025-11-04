import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db"; // your drizzle instance
import { account, session, user, verification } from "@/db/schema/auth";
import { z } from "zod";

// 密码验证schema
const passwordSchema = z.string()
    .min(9, '密码至少需要9个字符')
    .regex(/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        '密码必须包含字母、数字和特殊符号');

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg", // or "mysql", "sqlite"
        schema: {
            user: user,
            account: account,
            session: session,
            verification: verification,
        }
    }),
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true, // 需要邮箱验证
        minPasswordLength: 9,
        maxPasswordLength: 128,
    },
    session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // 1 day
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60, // 5 minutes
        }
    },
    socialProviders: {
        // 可以在这里添加社交登录提供商
    },
    // 自定义密码验证
    advanced: {
        generateId: false, // 使用默认ID生成
        crossSubDomainCookies: {
            enabled: false
        }
    }
});

// 密码验证函数
export function validatePassword(password: string): { isValid: boolean; error?: string } {
    try {
        passwordSchema.parse(password);
        return { isValid: true };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return {
                isValid: false,
                error: error.errors[0]?.message || '密码格式不正确'
            };
        }
        return {
            isValid: false,
            error: '密码验证失败'
        };
    }
}