import express from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { registerSchema, loginSchema } from '../utils/validation';
import { signAccess } from '../lib/jwt';
import { sendVerificationEmail } from '../services/mailer';

const router = express.Router();

function fingerprint(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function createRefreshTokenFor(userId: string) {
  const token = crypto.randomBytes(64).toString('hex');
  const fp = fingerprint(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { userId, fingerprint: fp, expiresAt } });
  return token;
}

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const hashed = await bcrypt.hash(parsed.password, 10);
    const user = await prisma.user.create({
      data: { email: parsed.email, password: hashed, name: parsed.name },
    });
    await prisma.wallet.create({ data: { userId: user.id } });
    // create email verification
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.emailVerification.create({ data: { userId: user.id, token, expiresAt } });
    // send verification email (best-effort)
    sendVerificationEmail(user.email, token).catch(() => {});
    const access = signAccess({ id: user.id, role: user.role });
    const refresh = await createRefreshTokenFor(user.id);
    res.json({ access, refresh, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Invalid' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(parsed.password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const access = signAccess({ id: user.id, role: user.role });
    const refresh = await createRefreshTokenFor(user.id);
    res.json({ access, refresh, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Invalid' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const token = req.body.refresh;
    if (!token) return res.status(400).json({ error: 'Missing' });
    const fp = fingerprint(token);
    const record = await prisma.refreshToken.findUnique({ where: { fingerprint: fp } });
    if (!record) return res.status(401).json({ error: 'Invalid refresh' });
    if (record.revoked) return res.status(401).json({ error: 'Revoked' });
    if (record.expiresAt < new Date()) return res.status(401).json({ error: 'Expired' });
    // rotate: revoke old and create new
    await prisma.refreshToken.update({ where: { id: record.id }, data: { revoked: true } });
    const newToken = await createRefreshTokenFor(record.userId);
    const access = signAccess({ id: record.userId });
    res.json({ access, refresh: newToken });
  } catch (err) {
    res.status(400).json({ error: 'Invalid refresh' });
  }
});

export default router;
