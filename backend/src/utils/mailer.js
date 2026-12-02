const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

async function sendMail({ to, subject, html, attachments }) {
  try {
    await getTransporter().sendMail({
      from: process.env.FROM_EMAIL,
      to,
      subject,
      html,
      attachments,
    });
  } catch (err) {
    console.error('Failed to send email:', err.message);
  }
}

module.exports = { sendMail };
