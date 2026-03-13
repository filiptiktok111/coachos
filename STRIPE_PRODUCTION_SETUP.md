# 💳 **STRIPE PRODUCTION SETUP - COMPLETE GUIDE**

## 🚀 **OVERVIEW**
This guide will walk you through setting up Stripe payments for your fitness tracker app from scratch to production. Your app is **SECURITY-READY** and just needs Stripe configuration.

---

## 📋 **PREREQUISITES**
- ✅ Your app is deployed (Vercel frontend + Render backend)
- ✅ MongoDB Atlas database running
- ✅ Domain names for frontend and backend
- ✅ HTTPS enabled on both domains

---

## 🔧 **STEP 1: CREATE STRIPE ACCOUNT**

### 1.1 Sign Up for Stripe
1. Go to **https://stripe.com**
2. Click **"Start now"** or **"Sign up"**
3. Fill in your business information:
   - **Business name**: "Coach OS" or your business name
   - **Country**: Your country
   - **Business type**: Select appropriate type
4. Verify your email address
5. Complete phone verification

### 1.2 Complete Account Setup
1. **Business details**:
   - Legal business name
   - Business address
   - Tax ID (if applicable)
   - Website URL: Your frontend domain
2. **Banking information**:
   - Bank account for payouts
   - Routing and account numbers
3. **Identity verification**:
   - Upload required documents
   - Personal information for account holders

⚠️ **Important**: Complete ALL verification steps before going live!

---

## 🔑 **STEP 2: GET YOUR STRIPE KEYS**

### 2.1 Access Your Dashboard
1. Log into **https://dashboard.stripe.com**
2. You'll see a toggle for **"Test mode"** vs **"Live mode"**

### 2.2 Get Test Keys (For Development)
1. Ensure **"Test mode"** is ON (toggle in top right)
2. Go to **"Developers"** → **"API keys"**
3. Copy these keys:
   ```
   Publishable key: pk_test_51...
   Secret key: sk_test_51...
   ```

### 2.3 Get Live Keys (For Production)
1. Switch to **"Live mode"** (toggle in top right)
2. Go to **"Developers"** → **"API keys"**
3. Copy these keys:
   ```
   Publishable key: pk_live_51...
   Secret key: sk_live_51...
   ```

⚠️ **NEVER** share your secret keys or commit them to code!

---

## 🔗 **STEP 3: CONFIGURE WEBHOOKS**

### 3.1 Create Webhook Endpoint
1. In Stripe Dashboard, go to **"Developers"** → **"Webhooks"**
2. Click **"Add endpoint"**
3. **Endpoint URL**: `https://your-backend-domain.com/api/stripe/webhook`
   - Replace `your-backend-domain.com` with your actual backend URL
   - Example: `https://client-api.onrender.com/api/stripe/webhook`

### 3.2 Select Events
Select these events (click **"Select events"**):
- ✅ `payment_intent.succeeded`
- ✅ `payment_method.attached`
- ✅ `customer.subscription.created`
- ✅ `customer.subscription.updated`
- ✅ `customer.subscription.deleted`
- ✅ `invoice.payment_succeeded`
- ✅ `invoice.payment_failed`

### 3.3 Get Webhook Secret
1. After creating the webhook, click on it
2. In the **"Signing secret"** section, click **"Reveal"**
3. Copy the webhook secret: `whsec_...`

---

## 🌍 **STEP 4: CONFIGURE ENVIRONMENT VARIABLES**

### 4.1 Backend Environment Variables (Render)
1. Go to your **Render dashboard**
2. Select your backend service
3. Go to **"Environment"** tab
4. Add these variables:

```bash
# REQUIRED - Stripe Configuration
STRIPE_SECRET_KEY=sk_live_51ABC123_your_actual_live_secret_key
STRIPE_WEBHOOK_SECRET=whsec_1234567890abcdef_your_webhook_secret

# REQUIRED - Security
JWT_SECRET=your_super_secure_32_character_minimum_secret_key_here
NODE_ENV=production

# REQUIRED - Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database

# OPTIONAL - Admin Access
ADMIN_SECRET=your_secure_admin_registration_code

# OPTIONAL - Frontend URL
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

### 4.2 Frontend Environment Variables (Vercel)
1. Go to your **Vercel dashboard**
2. Select your frontend project
3. Go to **"Settings"** → **"Environment Variables"**
4. Add these variables:

```bash
# REQUIRED - Stripe
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51ABC123_your_actual_live_publishable_key

# OPTIONAL - API URL (if different from default)
VITE_API_URL=https://your-backend-domain.com
```

### 4.3 Redeploy Both Services
1. **Render**: Your backend will auto-redeploy when you save environment variables
2. **Vercel**: Trigger a new deployment to pick up environment variables

---

## 🧪 **STEP 5: TEST YOUR SETUP**

### 5.1 Test with Stripe Test Cards (Test Mode First)
Use test environment variables and these test cards:

**Successful Payment**:
- Card: `4242 4242 4242 4242`
- Expiry: Any future date (e.g., `12/25`)
- CVC: Any 3 digits (e.g., `123`)

**3D Secure Authentication**:
- Card: `4000 0025 0000 3155`
- Follow authentication prompts

**Declined Payment**:
- Card: `4000 0000 0000 0002`

### 5.2 Test Registration Flow
1. Go to your frontend registration page
2. Fill out user details
3. Enter test card information
4. Complete registration
5. Verify:
   - User created in your database
   - Stripe customer created
   - Subscription created
   - Webhook received

### 5.3 Check Stripe Dashboard
1. Go to **"Customers"** - see new customer
2. Go to **"Subscriptions"** - see active subscription
3. Go to **"Developers"** → **"Webhooks"** - see successful webhook deliveries

---

## 🚀 **STEP 6: GO LIVE**

### 6.1 Switch to Live Mode
1. Update environment variables with **LIVE** keys:
   ```bash
   # Backend
   STRIPE_SECRET_KEY=sk_live_51...
   STRIPE_WEBHOOK_SECRET=whsec_... (from live webhook)
   
   # Frontend
   VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51...
   ```

### 6.2 Create Live Webhook
1. Switch Stripe dashboard to **"Live mode"**
2. Create new webhook with same settings as test
3. Use the new live webhook secret

### 6.3 Test with Real Cards (Small Amounts)
⚠️ **Use your own card for testing**:
1. Test with $1-5 transactions
2. Verify money is actually charged
3. Check webhook delivery
4. Verify subscription creation
5. Test cancellation flow

---

## 💰 **STEP 7: CONFIGURE PRICING**

### 7.1 Current Pricing Setup
Your app is configured for:
- **Monthly subscription**: $99.00/month
- **Currency**: USD
- **Billing cycle**: Monthly

### 7.2 Modify Pricing (Optional)
To change the price, update in:

**Backend** (`server/src/controllers/auth.controller.ts`):
```typescript
unit_amount: 9900, // $99.00 in cents
```

**Frontend** (registration component):
```typescript
amount: 9900, // $99.00 in cents
```

### 7.3 Create Products in Stripe Dashboard
1. Go to **"Products"** → **"Add product"**
2. **Name**: "Coach OS Monthly Subscription"
3. **Pricing**: $99.00 monthly recurring
4. **Currency**: USD
5. Save the product

---

## 🔍 **STEP 8: MONITORING & MAINTENANCE**

### 8.1 Set Up Monitoring
1. **Stripe Dashboard**:
   - Monitor payment success rates
   - Watch for failed payments
   - Check webhook delivery status

2. **Your App**:
   - Monitor error logs
   - Track user registration success
   - Watch subscription status

### 8.2 Handle Failed Payments
Your app automatically handles:
- ✅ Failed payment notifications
- ✅ Subscription status updates
- ✅ User access management

### 8.3 Regular Maintenance
- [ ] Check webhook delivery weekly
- [ ] Monitor payment success rates
- [ ] Review failed payment reasons
- [ ] Update Stripe API versions as needed

---

## 🚨 **TROUBLESHOOTING**

### Common Issues:

**1. "Payment system not configured"**
- ✅ Check `STRIPE_SECRET_KEY` is set correctly
- ✅ Verify no spaces or extra characters
- ✅ Ensure using live key for production

**2. "Webhook signature verification failed"**
- ✅ Check `STRIPE_WEBHOOK_SECRET` matches dashboard
- ✅ Verify webhook endpoint URL is correct
- ✅ Ensure webhook is in live mode for production

**3. "Customer creation failed"**
- ✅ Verify Stripe account is fully activated
- ✅ Check API key permissions
- ✅ Ensure business verification is complete

**4. "Subscription not created"**
- ✅ Check payment method is valid
- ✅ Verify customer exists
- ✅ Check Stripe logs for errors

### Getting Help:
- **Stripe Support**: https://support.stripe.com
- **Stripe Documentation**: https://stripe.com/docs
- **Your App Logs**: Check Render/Vercel logs

---

## ✅ **FINAL CHECKLIST**

Before going live, verify:

### Stripe Account:
- [ ] Account fully verified and activated
- [ ] Banking information added
- [ ] Business details complete
- [ ] Live mode enabled

### Environment Variables:
- [ ] Live Stripe keys configured
- [ ] Webhook secret updated
- [ ] JWT_SECRET set (32+ characters)
- [ ] NODE_ENV=production

### Testing:
- [ ] Test registration with real card ($1-5)
- [ ] Verify webhook delivery
- [ ] Check subscription creation
- [ ] Test user dashboard access
- [ ] Verify payment history

### Monitoring:
- [ ] Stripe dashboard monitoring set up
- [ ] Error logging configured
- [ ] Webhook delivery monitoring active

---

## 🎉 **CONGRATULATIONS!**

Your Stripe payment system is now **LIVE** and **PRODUCTION-READY**! 

Your fitness tracker app can now:
- ✅ Accept real payments
- ✅ Create subscriptions
- ✅ Manage customers
- ✅ Handle webhooks
- ✅ Process refunds
- ✅ Track payment history

**You're ready to start accepting payments!** 💳🚀

---

**Last Updated**: December 2024  
**Status**: ✅ Production Ready 