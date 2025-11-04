import nodemailer from 'nodemailer';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;
  private fromEmail: string;
  private fromName: string;

  constructor() {
    // 验证必需的环境变量
    const requiredEnvVars = [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASS',
      'FROM_EMAIL'
    ];

    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    if (missingVars.length > 0) {
      throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }

    const config: EmailConfig = {
      host: process.env.SMTP_HOST!,
      port: parseInt(process.env.SMTP_PORT!, 10),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER!,
        pass: process.env.SMTP_PASS!,
      },
    };

    this.fromEmail = process.env.FROM_EMAIL!;
    this.fromName = process.env.FROM_NAME || 'Auth System';

    this.transporter = nodemailer.createTransporter(config);
  }

  /**
   * 发送邮件的通用方法
   */
  private async sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
    try {
      const mailOptions = {
        from: `"${this.fromName}" <${this.fromEmail}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.generateTextFromHtml(options.html),
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', info.messageId);
      return { success: true };
    } catch (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * 从HTML生成纯文本版本
   */
  private generateTextFromHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '') // 移除HTML标签
      .replace(/&nbsp;/g, ' ') // 替换空格实体
      .replace(/&amp;/g, '&') // 替换&实体
      .replace(/&lt;/g, '<') // 替换<实体
      .replace(/&gt;/g, '>') // 替换>实体
      .replace(/&quot;/g, '"') // 替换"实体
      .replace(/&#39;/g, "'") // 替换'实体
      .replace(/\s+/g, ' ') // 替换多个空格为单个空格
      .trim();
  }

  /**
   * 发送密码重置邮件
   */
  async sendPasswordResetEmail(email: string, resetToken: string, userName?: string): Promise<{ success: boolean; error?: string }> {
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;

    const subject = '重置您的密码';
    const html = this.generatePasswordResetTemplate(userName || email, resetUrl);
    const text = `您好 ${userName || email}，\n\n我们收到了重置您账户密码的请求。请点击以下链接重置您的密码：\n\n${resetUrl}\n\n如果您没有请求重置密码，请忽略此邮件。\n\n此链接将在2小时后过期。\n\n祝好，\n团队`;

    return this.sendEmail({
      to: email,
      subject,
      html,
      text
    });
  }

  /**
   * 发送邮箱验证邮件
   */
  async sendEmailVerificationEmail(email: string, verificationToken: string, userName?: string): Promise<{ success: boolean; error?: string }> {
    const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/verify-email/${verificationToken}`;

    const subject = '验证您的邮箱地址';
    const html = this.generateEmailVerificationTemplate(userName || email, verificationUrl);
    const text = `您好 ${userName || email}，\n\n感谢您注册我们的服务！请点击以下链接验证您的邮箱地址：\n\n${verificationUrl}\n\n如果您没有注册账户，请忽略此邮件。\n\n祝好，\n团队`;

    return this.sendEmail({
      to: email,
      subject,
      html,
      text
    });
  }

  /**
   * 生成密码重置邮件模板
   */
  private generatePasswordResetTemplate(userName: string, resetUrl: string): string {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>重置密码</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background-color: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #e9ecef;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #007bff;
            margin-bottom: 10px;
        }
        .title {
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #2c3e50;
        }
        .content {
            margin-bottom: 30px;
        }
        .button {
            display: inline-block;
            background-color: #007bff;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: 500;
            margin: 20px 0;
            text-align: center;
        }
        .button:hover {
            background-color: #0056b3;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            font-size: 14px;
            color: #6c757d;
            text-align: center;
        }
        .warning {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            color: #856404;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">Auth System</div>
        </div>

        <div class="content">
            <h1 class="title">重置您的密码</h1>

            <p>您好 <strong>${userName}</strong>，</p>

            <p>我们收到了重置您账户密码的请求。如果这是您本人的操作，请点击下面的按钮重置您的密码：</p>

            <div style="text-align: center;">
                <a href="${resetUrl}" class="button">重置密码</a>
            </div>

            <p>或者，您也可以复制以下链接到浏览器地址栏：</p>
            <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">
                ${resetUrl}
            </p>

            <div class="warning">
                <strong>重要提醒：</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>此链接将在 <strong>2小时</strong> 后过期</li>
                    <li>如果您没有请求重置密码，请忽略此邮件</li>
                    <li>为了您的账户安全，请不要将此链接分享给他人</li>
                </ul>
            </div>
        </div>

        <div class="footer">
            <p>如果您有任何问题，请联系我们的客服团队。</p>
            <p>此邮件由系统自动发送，请勿回复。</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * 生成邮箱验证邮件模板
   */
  private generateEmailVerificationTemplate(userName: string, verificationUrl: string): string {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>验证邮箱</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background-color: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #e9ecef;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #28a745;
            margin-bottom: 10px;
        }
        .title {
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #2c3e50;
        }
        .content {
            margin-bottom: 30px;
        }
        .button {
            display: inline-block;
            background-color: #28a745;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: 500;
            margin: 20px 0;
            text-align: center;
        }
        .button:hover {
            background-color: #218838;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            font-size: 14px;
            color: #6c757d;
            text-align: center;
        }
        .info-box {
            background-color: #d1ecf1;
            border: 1px solid #bee5eb;
            color: #0c5460;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">Auth System</div>
        </div>

        <div class="content">
            <h1 class="title">验证您的邮箱地址</h1>

            <p>欢迎 <strong>${userName}</strong>！</p>

            <p>感谢您注册我们的服务！为了确保您的账户安全并正常使用所有功能，请点击下面的按钮验证您的邮箱地址：</p>

            <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">验证邮箱</a>
            </div>

            <p>或者，您也可以复制以下链接到浏览器地址栏：</p>
            <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">
                ${verificationUrl}
            </p>

            <div class="info-box">
                <strong>为什么要验证邮箱？</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>确保账户安全</li>
                    <li>接收重要通知</li>
                    <li>使用所有账户功能</li>
                    <li>在忘记密码时能够重置</li>
                </ul>
            </div>
        </div>

        <div class="footer">
            <p>如果您有任何问题，请联系我们的客服团队。</p>
            <p>此邮件由系统自动发送，请勿回复。</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * 测试邮件配置
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('Email service connection test successful');
      return true;
    } catch (error) {
      console.error('Email service connection test failed:', error);
      return false;
    }
  }
}

// 创建邮件服务实例
let emailService: EmailService | null = null;

export function getEmailService(): EmailService {
  if (!emailService) {
    emailService = new EmailService();
  }
  return emailService;
}

export { EmailService };
export type { EmailConfig, EmailOptions };