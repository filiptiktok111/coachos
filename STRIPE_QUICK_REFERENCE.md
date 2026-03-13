# 💳 **STRIPE QUICK REFERENCE CARD**

## 🔑 **ESSENTIAL LINKS**
- **Stripe Dashboard**: https://dashboard.stripe.com
- **API Keys**: Dashboard → Developers → API keys
- **Webhooks**: Dashboard → Developers → Webhooks
- **Test Cards**: https://stripe.com/docs/testing

## 🌍 **ENVIRONMENT VARIABLES**

### Backend (Render)
```bash
STRIPE_SECRET_KEY=sk_live_51...
STRIPE_WEBHOOK_SECRET=whsec_...
JWT_SECRET=your_32_char_secret
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
```

### Frontend (Vercel)
```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51...
```

## 🔗 **WEBHOOK CONFIGURATION**
- **URL**: `https://your-backend.com/api/stripe/webhook`
- **Events**: 
  - `payment_intent.succeeded`
  - `payment_method.attached`
  - `customer.subscription.*`
  - `invoice.payment_*`

## 🧪 **TEST CARDS**
- **Success**: `4242 4242 4242 4242`
- **3D Secure**: `4000 0025 0000 3155`
- **Declined**: `4000 0000 0000 0002`
- **Expiry**: Any future date (12/25)
- **CVC**: Any 3 digits (123)

## 💰 **CURRENT PRICING**
- **Amount**: $99.00/month
- **Currency**: USD
- **Code**: `9900` (cents)

## 🚨 **TROUBLESHOOTING**
1. **"Payment system not configured"** → Check STRIPE_SECRET_KEY
2. **"Webhook failed"** → Check STRIPE_WEBHOOK_SECRET
3. **"Customer creation failed"** → Verify Stripe account activation

## ✅ **GO-LIVE CHECKLIST**
- [ ] Stripe account verified
- [ ] Live keys configured
- [ ] Webhook created (live mode)
- [ ] Test with real card ($1-5)
- [ ] Monitor webhook delivery

---
**Your app is PRODUCTION-READY! Just add the keys and go live! 🚀** 