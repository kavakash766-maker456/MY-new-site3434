import express from 'express';
import prisma from '../lib/prisma';
import { requireAuth, AuthedRequest } from '../middleware/auth';

const router = express.Router();

router.get('/:jobId', requireAuth, async (req: AuthedRequest, res) => {
  const jobId = req.params.jobId;
  const job = await prisma.job.findUnique({ where: { id: jobId }, include: { escrow: true } });
  if (!job) return res.status(404).json({ error: 'Not found' });
  res.json({ escrow: job.escrow });
});

// Admin releases escrow to worker (calculates commission)
router.post('/:jobId/release', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const jobId = req.params.jobId;
  const job = await prisma.job.findUnique({ where: { id: jobId }, include: { escrow: true, worker: true, employer: true } });
  if (!job || !job.escrow) return res.status(404).json({ error: 'Invalid job or escrow' });
  if (job.status === 'COMPLETED') return res.status(400).json({ error: 'Already released' });
  const escrow = job.escrow;
  const commission = Math.round(escrow.amount * 0.10);
  const payout = escrow.amount - commission;
  // create commission transaction
  await prisma.transaction.create({
    data: { type: 'COMMISSION', amount: commission, toUserId: null, status: 'COMPLETED', jobId },
  });
  // release to worker wallet
  if (job.workerId) {
    await prisma.wallet.update({ where: { userId: job.workerId }, data: { balance: { increment: payout } } as any });
  }
  await prisma.transaction.update({ where: { id: escrow.id }, data: { status: 'COMPLETED', type: 'RELEASE' } });
  await prisma.job.update({ where: { id: jobId }, data: { status: 'COMPLETED' } });
  res.json({ ok: true, payout, commission });
});

export default router;
