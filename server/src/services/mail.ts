import nodemailer from "nodemailer";
import { config } from "../config.js";
import { HttpError } from "../middleware/error.js";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!config.SMTP_USER || !config.SMTP_PASS) {
    throw new HttpError(503, "邮箱验证码服务暂未配置。");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_SECURE,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS
      }
    });
  }

  return transporter;
}

export async function sendVerificationEmail(email: string, code: string) {
  const mailer = getTransporter();
  const from = config.SMTP_FROM ?? config.SMTP_USER!;

  await mailer.sendMail({
    from,
    to: email,
    subject: "心途注册验证码",
    text: `你的心途注册验证码是 ${code}，10 分钟内有效。`,
    html: `
      <div style="font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif;padding:24px;background:#f8fafc;color:#0f172a">
        <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e2e8f0">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.18em;color:#94a3b8">XINTU</p>
          <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2">心途注册验证码</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.8;color:#475569">
            你正在注册心途账号，请使用下面的验证码完成注册。
          </p>
          <div style="margin:0 0 24px;padding:18px 20px;border-radius:18px;background:#0f172a;color:#ffffff;font-size:30px;font-weight:700;letter-spacing:0.28em;text-align:center">
            ${code}
          </div>
          <p style="margin:0;font-size:13px;line-height:1.8;color:#64748b">
            验证码 10 分钟内有效。如果这不是你的操作，可以忽略这封邮件。
          </p>
        </div>
      </div>
    `
  });
}

export async function sendPasswordResetEmail(email: string, code: string) {
  const mailer = getTransporter();
  const from = config.SMTP_FROM ?? config.SMTP_USER!;

  await mailer.sendMail({
    from,
    to: email,
    subject: "心途密码重置验证码",
    text: `你的心途密码重置验证码是 ${code}，10 分钟内有效。`,
    html: `
      <div style="font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif;padding:24px;background:#f8fafc;color:#0f172a">
        <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e2e8f0">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.18em;color:#94a3b8">XINTU</p>
          <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2">心途密码重置验证码</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.8;color:#475569">
            你正在重置心途账号密码，请使用下面的验证码完成操作。
          </p>
          <div style="margin:0 0 24px;padding:18px 20px;border-radius:18px;background:#0f172a;color:#ffffff;font-size:30px;font-weight:700;letter-spacing:0.28em;text-align:center">
            ${code}
          </div>
          <p style="margin:0;font-size:13px;line-height:1.8;color:#64748b">
            验证码 10 分钟内有效。如果这不是你的操作，可以忽略这封邮件。
          </p>
        </div>
      </div>
    `
  });
}

export async function sendChangeEmailVerificationEmail(email: string, code: string) {
  const mailer = getTransporter();
  const from = config.SMTP_FROM ?? config.SMTP_USER!;

  await mailer.sendMail({
    from,
    to: email,
    subject: "心途修改邮箱验证码",
    text: `你的心途修改邮箱验证码是 ${code}，10 分钟内有效。`,
    html: `
      <div style="font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif;padding:24px;background:#f8fafc;color:#0f172a">
        <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:1px solid #e2e8f0">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.18em;color:#94a3b8">XINTU</p>
          <h1 style="margin:0 0 16px;font-size:28px;line-height:1.2">修改邮箱验证码</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.8;color:#475569">
            你正在修改心途账号绑定邮箱，请使用下面的验证码完成验证。
          </p>
          <div style="margin:0 0 24px;padding:18px 20px;border-radius:18px;background:#0f172a;color:#ffffff;font-size:30px;font-weight:700;letter-spacing:0.28em;text-align:center">
            ${code}
          </div>
          <p style="margin:0;font-size:13px;line-height:1.8;color:#64748b">
            验证码 10 分钟内有效。如果这不是你的操作，可以忽略这封邮件。
          </p>
        </div>
      </div>
    `
  });
}
