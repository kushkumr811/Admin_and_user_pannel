const nodemailer = require('nodemailer');

let cachedTransporter = null;
let etherealAccount = null;

const getTransporter = async () => {
  if (cachedTransporter) return cachedTransporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    return cachedTransporter;
  }

  etherealAccount = await nodemailer.createTestAccount();
  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: etherealAccount.user,
      pass: etherealAccount.pass
    }
  });

  console.log(
    '\x1b[33m%s\x1b[0m',
    '[Email] SMTP not configured — using Ethereal test inbox. Set SMTP_USER/SMTP_PASS in .env for real delivery.'
  );

  return cachedTransporter;
};

const sendOtpEmail = async (toEmail, otp, userName = 'User') => {
  const transporter = await getTransporter();
  const from = process.env.SMTP_FROM || '"Liquidmorphism Portal" <no-reply@liquidmorphismportal.com>';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #0a0e27; color: #e8ecff; border-radius: 16px;">
      <h2 style="color: #00f0ff; margin-top: 0;">Password Reset OTP</h2>
      <p>Hello ${userName},</p>
      <p>Use this one-time code to reset your portal password. It expires in <strong>10 minutes</strong>.</p>
      <div style="font-size: 32px; letter-spacing: 8px; font-weight: bold; color: #ff007f; background: rgba(255,255,255,0.06); padding: 16px 24px; border-radius: 12px; text-align: center; margin: 24px 0;">
        ${otp}
      </div>
      <p style="font-size: 13px; color: #a0a5d0;">If you did not request this, ignore this email.</p>
      <p style="font-size: 12px; color: #6b7194;">© Liquidmorphism Employee Portal</p>
    </div>
  `;

  const info = await transporter.sendMail({
    from,
    to: toEmail,
    subject: 'Your Liquidmorphism Portal password reset OTP',
    html,
    text: `Your password reset OTP is: ${otp}. It expires in 10 minutes.`
  });

  const previewUrl = nodemailer.getTestMessageUrl(info);

  return {
    messageId: info.messageId,
    previewUrl: previewUrl || null,
    usedEthereal: !(process.env.SMTP_USER && process.env.SMTP_PASS)
  };
};

module.exports = { sendOtpEmail, getTransporter };
