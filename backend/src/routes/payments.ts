import express from 'express';
import Stripe from 'stripe';
import { requireAuth, AuthedRequest } from '../middleware/auth';
import prisma from '../lib/prisma';

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2024-11-01' });

// Create a Stripe Checkout Session to fund escrow for a job
router.post('/create-session', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { jobId } = req.body;
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const amount = job.price; // cents
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: job.currency?.toLowerCase() || 'usd',
            product_data: { name: job.title },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/cancel`,
      metadata: { jobId },
    });

    // attach to existing escrow transaction for job
    const tx = await prisma.transaction.findFirst({ where: { jobId, type: 'ESCROW', status: 'PENDING' } });
    if (tx) {
      await prisma.transaction.update({ where: { id: tx.id }, data: { stripeSessionId: session.id } });
    } else {
      // create if missing
      await prisma.transaction.create({ data: { type: 'ESCROW', amount: job.price, fromUserId: req.user.id, status: 'PENDING', jobId: job.id, stripeSessionId: session.id } });
    }

    res.json({ url: session.url });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Payment error' });
  }
});

export default router;
