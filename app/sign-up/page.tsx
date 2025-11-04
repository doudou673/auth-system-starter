"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { signUp } from "@/lib/auth-client";
import { Loader2, Eye, EyeOff, CheckCircle, AlertCircle } from "lucide-react";

const signUpSchema = z.object({
    name: z.string().min(2, "姓名至少需要2个字符"),
    email: z.string().email("请输入有效的邮箱地址"),
    password: z
        .string()
        .min(9, "密码至少需要9个字符")
        .regex(/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
            "密码必须包含字母、数字和特殊符号"),
    confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
    message: "密码不匹配",
    path: ["confirmPassword"],
});

type SignUpForm = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [emailVerificationSent, setEmailVerificationSent] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState("");
    const router = useRouter();

    // 密码强度检查函数
    const getPasswordStrength = (password: string) => {
        if (!password) return { strength: 0, text: "", color: "" };

        let strength = 0;
        if (password.length >= 9) strength++;
        if (/[a-z]/.test(password)) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/\d/.test(password)) strength++;
        if (/[@$!%*?&]/.test(password)) strength++;

        const strengthData = [
            { strength: 0, text: "很弱", color: "text-red-500" },
            { strength: 1, text: "弱", color: "text-red-400" },
            { strength: 2, text: "一般", color: "text-yellow-500" },
            { strength: 3, text: "较强", color: "text-blue-500" },
            { strength: 4, text: "强", color: "text-green-500" },
            { strength: 5, text: "很强", color: "text-green-600" },
        ];

        return strengthData[Math.min(strength, 4)];
    };

    const form = useForm<SignUpForm>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
        },
    });

    const onSubmit = async (data: SignUpForm) => {
        setIsLoading(true);
        setError("");

        try {
            const result = await signUp.email({
                email: data.email,
                password: data.password,
                name: data.name,
            });

            if (result.error) {
                setError(result.error.message || "注册失败");
            } else {
                // 发送邮箱验证邮件
                try {
                    const verifyResponse = await fetch("/api/auth/verify-email", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            action: "send-verification",
                            email: data.email,
                        }),
                    });

                    if (verifyResponse.ok) {
                        setEmailVerificationSent(true);
                        setRegisteredEmail(data.email);
                    }
                } catch (emailError) {
                    // 即使邮件发送失败，注册仍然成功
                    console.error("Failed to send verification email:", emailError);
                }

                if (!emailVerificationSent) {
                    router.push("/dashboard");
                }
            }
        } catch (err) {
            setError("发生意外错误，请稍后再试");
        } finally {
            setIsLoading(false);
        }
    };

    const watchedPassword = form.watch("password");
    const passwordStrength = getPasswordStrength(watchedPassword);

    // 如果邮箱验证已发送，显示成功页面
    if (emailVerificationSent) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                            <CheckCircle className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-2xl font-bold">注册成功</CardTitle>
                        <CardDescription>
                            验证邮件已发送至 {registeredEmail}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="text-center">
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                请检查您的邮箱（包括垃圾邮件文件夹）并点击验证链接以激活账户。
                            </AlertDescription>
                        </Alert>
                    </CardContent>
                    <CardFooter className="flex flex-col space-y-2">
                        <Link href="/sign-in" className="w-full">
                            <Button className="w-full">
                                前往登录
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => {
                                // 重新发送验证邮件的逻辑
                                fetch("/api/auth/verify-email", {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                        action: "send-verification",
                                        email: registeredEmail,
                                    }),
                                });
                            }}
                        >
                            重新发送验证邮件
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">创建账户</CardTitle>
                    <CardDescription>
                        输入您的详细信息以创建新账户
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}
                            
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>姓名</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="输入您的姓名"
                                                {...field}
                                                disabled={isLoading}
                                                autoComplete="name"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>邮箱地址</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="email"
                                                placeholder="输入您的邮箱地址"
                                                {...field}
                                                disabled={isLoading}
                                                autoComplete="email"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>密码</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showPassword ? "text" : "password"}
                                                    placeholder="创建一个强密码"
                                                    {...field}
                                                    disabled={isLoading}
                                                    className="pr-10"
                                                    autoComplete="new-password"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    disabled={isLoading}
                                                >
                                                    {showPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </Button>
                                            </div>
                                        </FormControl>
                                        {watchedPassword && (
                                            <div className="mt-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span>密码强度:</span>
                                                    <span className={passwordStrength.color}>
                                                        {passwordStrength.text}
                                                    </span>
                                                </div>
                                                <div className="mt-1 h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full transition-all duration-300 ${
                                                            passwordStrength.strength === 0 ? "bg-red-500" :
                                                            passwordStrength.strength === 1 ? "bg-red-400" :
                                                            passwordStrength.strength === 2 ? "bg-yellow-500" :
                                                            passwordStrength.strength === 3 ? "bg-blue-500" :
                                                            "bg-green-500"
                                                        }`}
                                                        style={{ width: `${(passwordStrength.strength / 4) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>确认密码</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input
                                                    type={showConfirmPassword ? "text" : "password"}
                                                    placeholder="再次输入密码"
                                                    {...field}
                                                    disabled={isLoading}
                                                    className="pr-10"
                                                    autoComplete="new-password"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                    disabled={isLoading}
                                                >
                                                    {showConfirmPassword ? (
                                                        <EyeOff className="h-4 w-4" />
                                                    ) : (
                                                        <Eye className="h-4 w-4" />
                                                    )}
                                                </Button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="space-y-2 text-xs text-muted-foreground">
                                <p>密码要求:</p>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>至少9个字符</li>
                                    <li>包含字母</li>
                                    <li>包含数字</li>
                                    <li>包含特殊符号 (@$!%*?&)</li>
                                </ul>
                            </div>

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        创建账户中...
                                    </>
                                ) : (
                                    "创建账户"
                                )}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
                <CardFooter className="text-center">
                    <p className="text-sm text-muted-foreground">
                        已有账户？{" "}
                        <Link href="/sign-in" className="font-medium text-primary hover:underline">
                            立即登录
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}