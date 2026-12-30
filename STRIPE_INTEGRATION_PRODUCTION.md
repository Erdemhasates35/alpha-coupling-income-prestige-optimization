# Stripe Pro++ Integration - Production Blueprint (α-Coupling)

## Architecture
- Next.js Server Action + Stripe Checkout Session
- Supabase profiles.plan = 'pro_plus' on webhook
- Fail-closed: Pro++ endpoints check plan before GNN/courtroom access
- Cost: Stripe standard fees, no new infra

## Server Action (src/app/actions/checkout.ts)
```ts
'use server';

import Stripe from 'stripe';
import { createClient } from '@/lib/supabase/server';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });

export async function createProPlusCheckout() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Auth required');

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: user.email,
    line_items: [{ price: process.env.STRIPE_PRO_PLUS_PRICE_ID!, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
    metadata: { user_id: user.id, plan: 'pro_plus' },
  });

  return { url: session.url };
}
```

## Webhook Handler (src/app/api/webhooks/stripe/route.ts)
```ts
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature')!;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    return NextResponse.json({ error: 'Webhook signature failed' }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;
    if (userId) {
      await supabase.from('profiles').update({ plan: 'pro_plus' }).eq('id', userId);
    }
  }

  return NextResponse.json({ received: true });
}
```

## Env
STRIPE_SECRET_KEY
STRIPE_PRO_PLUS_PRICE_ID
STRIPE_WEBHOOK_SECRET
NEXT_PUBLIC_APP_URL

## Prestige Link
Academic protocol + verified Pro++ revenue telemetry → arXiv / conference submission.

α-aligned: atomic update of plan → Swarm risk model + UI badge.