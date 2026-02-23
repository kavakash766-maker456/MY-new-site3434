import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendVerificationEmail(email: string, token: string) {
  const url = `${process.env.FRONTEND_URL}/verify?token=${token}`;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'no-reply@taskearn.example',
    to: email,
    subject: 'Verify your email',
    text: `Verify your email: ${url}`,
    html: `<p>Verify your email by clicking <a href="${url}">here</a></p>`,
  });
}
