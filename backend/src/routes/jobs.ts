import express from 'express';
import prisma from '../lib/prisma';
import { jobCreateSchema } from '../utils/validation';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import redis from '../lib/redis';
import { enqueueEscrowRelease } from '../queues/escrowQueue';

const router = express.Router();

// Create job (employer funds escrow via Stripe in production)
router.post('/', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const parsed = jobCreateSchema.parse(req.body);
    const employerId = req.user.id;
    const job = await prisma.job.create({
      data: {
        title: parsed.title,
        description: parsed.description,
        price: Math.round(parsed.price * 100),
        employerId,
        status: 'PENDING',
      },
    });
    // Create pending escrow transaction
    const escrow = await prisma.transaction.create({
      data: {
        type: 'ESCROW',
        amount: job.price,
        fromUserId: employerId,
        status: 'PENDING',
        jobId: job.id,
      },
    });
    await prisma.job.update({ where: { id: job.id }, data: { escrowId: escrow.id } });
    // invalidate cache
    await redis.del('jobs:list');
    res.json({ job });
  } catch (err: any) {
    res.status(400).json({ error: err?.message });
  }
});

// List jobs (cached)
router.get('/', async (req, res) => {
  try {
    const cached = await redis.get('jobs:list');
    if (cached) return res.json(JSON.parse(cached));
    const jobs = await prisma.job.findMany({ where: { status: { not: 'CANCELLED' } }, include: { employer: true } });
    await redis.set('jobs:list', JSON.stringify(jobs), 'EX', 30);
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Approve job (admin)
router.post('/:id/approve', requireAuth, async (req: AuthedRequest, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
    const id = req.params.id;
    const job = await prisma.job.update({ where: { id }, data: { status: 'APPROVED' } });
    await redis.del('jobs:list');
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: 'Invalid' });
  }
});

// Worker marks job as completed with proof -> triggers release queue
router.post('/:id/submit-proof', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const id = req.params.id;
    const { url, note } = req.body;
    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return res.status(404).json({ error: 'Not found' });
    const proof = await prisma.proof.create({ data: { jobId: id, url, note } });
    // enqueue for release (admin approval or auto)
    await enqueueEscrowRelease(id, { proofId: proof.id });
    res.json({ ok: true, proof });
  } catch (err) {
    res.status(400).json({ error: 'Invalid' });
  }
});

// get specific job including escrow and proofs (for dashboards)
router.get('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const job = await prisma.job.findUnique({ where: { id }, include: { proofs: true, escrow: true, employer: true, worker: true } });
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: 'Invalid' });
  }
});

export default router;
