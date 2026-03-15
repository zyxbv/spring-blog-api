const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// 安全中间件
app.use(helmet());
app.use(cors({
    origin: ['https://springfdy.ct.ws', 'http://springfdy.ct.ws', 'https://hot-dragons-grin.loca.lt'],
    credentials: true
}));

// 速率限制
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20
});
app.use('/api/', limiter);

// 解析JSON
app.use(express.json());

// 邮箱配置
const emailConfig = {
    host: 'smtp.qq.com',
    port: 587,
    secure: false,
    auth: {
        user: 'yisqy00@qq.com', 
        pass: 'rxfjcdvrittecdbf'
    }
};

// 创建邮件传输器
const transporter = nodemailer.createTransport(emailConfig);

// 存储验证码（实际项目应存入数据库）
const verificationCodes = new Map();

// API：发送验证码
app.post('/api/send-code', async (req, res) => {
    try {
        const { email } = req.body;
        
        // 验证邮箱格式
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: '请输入有效的邮箱地址' });
        }

        // 生成6位验证码
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        // 存储验证码，设置5分钟过期
        verificationCodes.set(email, {
            code,
            expires: Date.now() + 5 * 60 * 1000
        });

        // 发送邮件
        const mailOptions = {
            from: '"Spring 博客" <yisqy00@qq.com>',
            to: email,
            subject: '【Spring 博客】登录验证码',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                    <h2 style="color: #5a67d8; text-align: center;">Spring 博客</h2>
                    <p style="color: #333; font-size: 16px;">您好，</p>
                    <p style="color: #333; font-size: 16px;">您的登录验证码是：</p>
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; font-size: 32px; font-weight: bold; text-align: center; padding: 20px; border-radius: 10px; letter-spacing: 8px; margin: 20px 0;">
                        ${code}
                    </div>
                    <p style="color: #666; font-size: 14px;">验证码有效期为 <strong>5分钟</strong>，请尽快完成验证。</p>
                    <p style="color: #999; font-size: 12px; margin-top: 30px; text-align: center;">如果这不是您的操作，请忽略此邮件。</p>
                </div>
            `
        };

        // 发送邮件
        await transporter.sendMail(mailOptions);
        
        console.log(`验证码已发送到 ${email}: ${code}`);
        
        res.json({ success: true, message: '验证码已发送到您的邮箱' });
        
    } catch (error) {
        console.error('发送邮件失败:', error);
        res.status(500).json({ error: '发送失败，请稍后重试' });
    }
});

// API：验证验证码
app.post('/api/verify-code', (req, res) => {
    try {
        const { email, code } = req.body;
        
        if (!email || !code) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const storedData = verificationCodes.get(email);
        
        if (!storedData) {
            return res.status(400).json({ error: '请先获取验证码' });
        }

        // 检查是否过期
        if (Date.now() > storedData.expires) {
            verificationCodes.delete(email);
            return res.status(400).json({ error: '验证码已过期，请重新获取' });
        }

        // 验证验证码
        if (code !== storedData.code) {
            return res.status(400).json({ error: '验证码错误' });
        }

        // 验证成功，删除验证码
        verificationCodes.delete(email);

        res.json({ success: true, message: '验证成功' });
        
    } catch (error) {
        console.error('验证失败:', error);
        res.status(500).json({ error: '验证失败' });
    }
});

// 测试邮箱连接
transporter.verify((error, success) => {
    if (error) {
        console.log('⚠️  邮箱配置有问题:', error.message);
        console.log('📧 请检查 package.json 里的邮箱配置');
    } else {
        console.log('✅ 邮箱服务已就绪');
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════╗
║      Spring 博客后端服务已启动              ║
╠═══════════════════════════════════════════╣
║  前端: http://localhost:9999              ║
║  后端: http://localhost:${PORT}                ║
╚═══════════════════════════════════════════╝

📧 邮箱验证码登录功能已启用
   请配置 server.js 中的邮箱信息后才能真正发送邮件
`);
});
