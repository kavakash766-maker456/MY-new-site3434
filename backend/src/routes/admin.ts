import express from 'express';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';

const router = express.Router();

router.get('/stats', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const users = await prisma.user.count();
  const jobs = await prisma.job.count();
  const revenue = await prisma.transaction.aggregate({ _sum: { amount: true } });
  res.json({ users, jobs, revenue: revenue._sum.amount || 0 });
});

// approve withdrawal
router.post('/withdrawals/:id/approve', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const id = req.params.id;
  const reqRec = await prisma.withdrawalRequest.findUnique({ where: { id } });
  if (!reqRec) return res.status(404).json({ error: 'Not found' });
  if (reqRec.status !== 'PENDING') return res.status(400).json({ error: 'Already processed' });
  // deduct from wallet and create transaction
  await prisma.wallet.update({ where: { userId: reqRec.userId }, data: { balance: { decrement: reqRec.amount } } as any });
  await prisma.transaction.create({ data: { type: 'WITHDRAWAL', amount: reqRec.amount, fromUserId: reqRec.userId, status: 'COMPLETED' } });
  await prisma.withdrawalRequest.update({ where: { id }, data: { status: 'COMPLETED', approvedById: req.user.id } });
  res.json({ ok: true });
});

// list withdrawal requests
router.get('/withdrawals', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const list = await prisma.withdrawalRequest.findMany({ include: { user: true } });
  res.json(list);
});

// list users
router.get('/users', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const list = await prisma.user.findMany({ select: { id: true, email: true, name: true, role: true, emailVerified: true, createdAt: true } });
  res.json(list);
});

// list transactions
router.get('/transactions', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const list = await prisma.transaction.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json(list);
});

export default router;
