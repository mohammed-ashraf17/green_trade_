import nodemailer from "nodemailer";
import { config } from "../../../../config/config.service.js";

// ── OTP Generator ─────────────────────────────────────────
export const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

// ── HTML Email Templates ─────────────────────────────────
export const otpEmailTemplate = (otp, type = "verify") => {
  const isReset = type === "reset";
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0d1f0e;font-family:'Segoe UI',sans-serif;">
  <div style="max-width:500px;margin:40px auto;background:#111f12;border-radius:16px;border:1px solid rgba(76,175,80,0.2);overflow:hidden;">
    <div style="background:linear-gradient(135deg,#1a3a1c 0%,#0d1f0e 100%);padding:32px;text-align:center;border-bottom:1px solid rgba(76,175,80,0.15);">
      <div style="width:50px;height:50px;background:#2e7d32;border-radius:10px;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;">
        <svg style="width:28px;height:28px;stroke:#fff;fill:none;stroke-width:2" viewBox="0 0 24 24"><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>
      </div>
      <h1 style="color:#fff;font-size:22px;font-weight:900;margin:0;letter-spacing:-0.5px">Green Trade</h1>
    </div>
    <div style="padding:36px 32px;text-align:center;">
      <h2 style="color:#f0f7f0;font-size:20px;font-weight:800;margin:0 0 10px">
        ${isReset ? "Reset Your Password" : "Verify Your Email"}
      </h2>
      <p style="color:#6b8f6e;font-size:14px;line-height:1.6;margin:0 0 28px">
        ${isReset ? "Use the code below to reset your password. It expires in 10 minutes." : "Use the code below to verify your email. It expires in 10 minutes."}
      </p>
      <div style="background:#1a3a1c;border:2px solid rgba(76,175,80,0.4);border-radius:12px;padding:24px;margin:0 0 28px;">
        <div style="color:#4caf50;font-size:42px;font-weight:900;letter-spacing:10px;font-variant-numeric:tabular-nums;">${otp}</div>
      </div>
      <p style="color:#3d5e40;font-size:12px;margin:0;">
        This code is valid for <strong style="color:#4caf50">10 minutes</strong> only.<br>
        Do not share it with anyone.<br>
        This code is sent <strong style="color:#4caf50">only to your Gmail</strong> and is not stored anywhere.
      </p>
    </div>
    <div style="padding:20px;background:#0f1c10;border-top:1px solid rgba(76,175,80,0.1);text-align:center;">
      <p style="color:#3d5e40;font-size:11px;margin:0">
        &copy; ${new Date().getFullYear()} Green Trade. If you didn't request this, please ignore this email.
      </p>
    </div>
  </div>
</body>
</html>`;
};

// ── Mailer ───────────────────────────────────────────────
const createTransporter = () =>
  nodemailer.createTransport({
    host: config.EMAIL_HOST,
    port: Number(config.EMAIL_PORT),
    secure: false,
    auth: { user: config.EMAIL_USER, pass: config.EMAIL_PASS },
    tls: { rejectUnauthorized: false },
  });

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Green Trade" <${config.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};
