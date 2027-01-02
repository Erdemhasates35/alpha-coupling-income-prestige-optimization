// Drop into legal-ai-platform: src/app/actions/checkout.ts (Server Action)
// Requires stripe package + env

/*
'use server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-11-20.acacia' });

export async function createProCheckout(userId: string) {
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: process.env.STRIPE_PRICE_PRO_PLUS!, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing/cancel`,
    client_reference_id: userId,
    metadata: { plan: 'pro_plus' },
  });
  return { url: session.url };
}
*/
