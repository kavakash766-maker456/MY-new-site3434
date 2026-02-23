import express from 'express';
import prisma from '../lib/prisma';
import { requireAuth, AuthedRequest } from '../middleware/auth';

const router = express.Router();

router.post('/request', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const userId = req.user.id;
    const { amount } = req.body; // cents
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) return res.status(404).json({ error: 'Wallet not found' });
    if (amount <= 0 || amount > wallet.balance) return res.status(400).json({ error: 'Invalid amount' });
    const reqRec = await prisma.withdrawalRequest.create({ data: { userId, amount, currency: 'USD' } });
    res.json({ ok: true, request: reqRec });
  } catch (err) {
    res.status(400).json({ error: 'Invalid' });
  }
});

export default router;
