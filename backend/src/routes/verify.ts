import express from 'express';
import prisma from '../lib/prisma';

const router = express.Router();

router.get('/', async (req, res) => {
  const token = String(req.query.token || '');
  if (!token) return res.status(400).json({ error: 'Missing token' });
  const record = await prisma.emailVerification.findUnique({ where: { token } });
  if (!record) return res.status(404).json({ error: 'Invalid token' });
  if (record.used) return res.status(400).json({ error: 'Already used' });
  if (record.expiresAt < new Date()) return res.status(400).json({ error: 'Expired' });
  await prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } });
  await prisma.emailVerification.update({ where: { id: record.id }, data: { used: true } });
  res.json({ ok: true });
});

export default router;
