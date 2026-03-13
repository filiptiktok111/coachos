# Stripe Payment Integration Setup

This guide will help you set up Stripe payments for user registration in your fitness tracker application.

## Prerequisites

1. A Stripe account (sign up at https://stripe.com)
2. Node.js and npm installed
3. Your fitness tracker application running

## Environment Variables

Add the following environment variables to your `.env` files:

### Frontend (.env)
```
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
```

### Backend (server/.env)
```
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
FRONTEND_URL=http://localhost:5173
```

## Getting Your Stripe Keys

1. **Log in to your Stripe Dashboard**
   - Go to https://dashboard.stripe.com
   - Sign in to your account

2. **Get your API Keys**
   - Navigate to "Developers" → "API keys"
   - Copy your "Publishable key" (starts with `pk_test_`)
   - Copy your "Secret key" (starts with `sk_test_`)

3. **Set up Webhooks (Optional)**
   - Navigate to "Developers" → "Webhooks"
   - Click "Add endpoint"
   - Set the endpoint URL to: `https://your-backend-url.com/api/stripe/webhook`
   - Select events: `payment_intent.succeeded`, `payment_method.attached`
   - Copy the webhook signing secret (starts with `whsec_`)

## Testing

For testing, you can use Stripe's test card numbers:

- **Successful payment**: 4242 4242 4242 4242
- **Requires authentication**: 4000 0025 0000 3155
- **Declined payment**: 4000 0000 0000 0002

Use any future expiry date (e.g., 12/25) and any 3-digit CVC.

## Features Implemented

1. **Payment Modal**: Beautiful Stripe payment form that opens during registration
2. **Card Validation**: Real-time validation of card details
3. **3D Secure Support**: Handles authentication when required
4. **Error Handling**: Comprehensive error messages for failed payments
5. **Success Flow**: Completes user registration after successful payment

## Payment Flow

1. User fills out registration form
2. Clicks "Proceed to Payment" button
3. Stripe payment modal opens
4. User enters card details
5. Payment is processed via Stripe API
6. On success, user registration is completed
7. User is redirected to their dashboard

## Subscription Amount

Currently set to $29.99 (2999 cents). You can modify this in:
- `src/pages/Register.tsx` (line with `amount={2999}`)

## Security Notes

- Never expose your secret key in frontend code
- Always validate payments on the backend
- Use HTTPS in production
- Implement proper webhook signature verification

## Troubleshooting

1. **"Stripe failed to load"**: Check your publishable key
2. **"Payment processing failed"**: Check your secret key and backend logs
3. **CORS errors**: Ensure your frontend URL is in the CORS configuration

## Production Deployment

1. Replace test keys with live keys from Stripe
2. Update webhook endpoints to production URLs
3. Ensure HTTPS is enabled
4. Test thoroughly with real card details (small amounts) 