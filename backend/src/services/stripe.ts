import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2024-11-01' });

export async function createPaymentIntent(amountCents: number, currency = 'usd') {
  const intent = await stripe.paymentIntents.create({ amount: amountCents, currency });
  return intent;
}
