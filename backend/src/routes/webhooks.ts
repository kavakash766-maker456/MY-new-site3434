import express from 'express';
import Stripe from 'stripe';
import prisma from '../lib/prisma';

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2024-11-01' });

router.post('/stripe', async (req: any, res) => {
  const sig = req.headers['stripe-signature'] as string | undefined;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.rawBody, sig || '', webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed.', err?.message);
    return res.status(400).send(`Webhook Error: ${err?.message}`);
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const sessId = session.id;
      const tx = await prisma.transaction.findUnique({ where: { stripeSessionId: sessId }, include: { job: true } });
      if (tx) {
        await prisma.transaction.update({ where: { id: tx.id }, data: { status: 'COMPLETED' } });
        // notify employer and admins
        await prisma.notification.create({ data: { userId: tx.fromUserId || tx.job?.employerId || '', title: 'Payment received', body: `Escrow funded for job ${tx.jobId}` } }).catch(()=>{});
        // emit via socket if available
        const io = req.app.get('io');
        if (io) io.emit('notification', { id: tx.id, title: 'Payment received', body: `Escrow funded for job ${tx.jobId}` });
      }
    }
    // handle other events if needed
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook handler error', err);
    res.status(500).end();
  }
});

export default router;
