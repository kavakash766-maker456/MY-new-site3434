import { Queue } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
export const escrowQueue = new Queue('escrow', { connection });

export async function enqueueEscrowRelease(jobId: string, payload: any) {
  await escrowQueue.add('release', { jobId, ...payload });
}
