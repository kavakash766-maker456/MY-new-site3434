import express from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';
import { generateSecret, toDataURL, verifyTOTP } from '../services/totp';

const router = express.Router();

router.post('/generate', requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.user.id;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return res.status(404).json({ error: 'Not found' });
  const secret = generateSecret(user.email || 'user');
  const qr = await toDataURL(secret.otpauth_url!);
  // store secret temporarily until verified
  await prisma.twoFactor.upsert({ where: { userId }, update: { secret: secret.base32, enabled: false }, create: { userId, secret: secret.base32, enabled: false } });
  res.json({ otpauth: secret.otpauth_url, qr });
});

router.post('/verify', requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.user.id;
  const { token } = req.body;
  const record = await prisma.twoFactor.findUnique({ where: { userId } });
  if (!record) return res.status(404).json({ error: 'Not found' });
  const ok = verifyTOTP(record.secret, String(token));
  if (!ok) return res.status(400).json({ error: 'Invalid token' });
  await prisma.twoFactor.update({ where: { userId }, data: { enabled: true } });
  res.json({ ok: true });
});

export default router;
