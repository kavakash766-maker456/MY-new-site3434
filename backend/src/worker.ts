import { Worker } from 'bullmq';
import Redis from 'ioredis';
import prisma from './lib/prisma';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

// Worker to process escrow release jobs
const worker = new Worker('escrow', async job => {
  if (job.name === 'release') {
    const jobId = job.data.jobId;
    // auto-approve release after lightweight checks
    const dbJob = await prisma.job.findUnique({ where: { id: jobId }, include: { escrow: true } });
    if (!dbJob || !dbJob.escrow) return;
    const escrow = dbJob.escrow;
    const commission = Math.round(escrow.amount * 0.10);
    const payout = escrow.amount - commission;
    if (dbJob.workerId) {
      await prisma.wallet.update({ where: { userId: dbJob.workerId }, data: { balance: { increment: payout } } as any });
    }
    await prisma.transaction.create({ data: { type: 'COMMISSION', amount: commission, status: 'COMPLETED', jobId } });
    await prisma.transaction.update({ where: { id: escrow.id }, data: { status: 'COMPLETED', type: 'RELEASE' } });
    await prisma.job.update({ where: { id: jobId }, data: { status: 'COMPLETED' } });
  }
});

worker.on('completed', (job) => console.log('Escrow job completed', job.id));
worker.on('failed', (job, err) => console.error('Escrow job failed', job?.id, err));
