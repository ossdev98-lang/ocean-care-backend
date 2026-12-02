import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

let transporter = null;

function getTransporter() {
  if (!transporter && config.smtp.host && config.smtp.user) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text, replyTo }) {
  const transport = getTransporter();
  if (!transport) {
    throw new Error('SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_FROM_EMAIL, and SMTP_PASS or SMTP_KEY.');
  }

  const mailOptions = {
    from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
    to,
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
  };

  const info = await transport.sendMail(mailOptions);
  return info;
}

export function getMissingSmtpSettings() {
  return Object.entries({
    SMTP_HOST: config.smtp.host,
    SMTP_USER: config.smtp.user,
    'SMTP_PASS or SMTP_KEY': config.smtp.pass,
    SMTP_FROM_EMAIL: config.smtp.fromEmail,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
}

export function isSmtpConfigured() {
  return getMissingSmtpSettings().length === 0;
}

export default { sendEmail, isSmtpConfigured, getMissingSmtpSettings, getTransporter };
