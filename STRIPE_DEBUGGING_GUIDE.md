# 🔧 **STRIPE DEBUGGING GUIDE**

## 🚨 **ISSUE: "Failed to execute 'json' on 'Response': Unexpected end of JSON input"**

This error indicates the backend is returning an empty or malformed response. Here's how to debug and fix it:

---

## 🔍 **STEP 1: CHECK ENVIRONMENT VARIABLES**

### Backend (Render Dashboard)
1. Go to your Render service → **Environment** tab
2. Verify these variables are set:
   ```bash
   STRIPE_SECRET_KEY=sk_live_51... (or sk_test_51... for testing)
   STRIPE_WEBHOOK_SECRET=whsec_...
   JWT_SECRET=your_32_character_secret
   NODE_ENV=production
   MONGODB_URI=mongodb+srv://...
   ```

### Frontend (Vercel Dashboard)
1. Go to your Vercel project → **Settings** → **Environment Variables**
2. Verify:
   ```bash
   VITE_STRIPE_PUBLISHABLE_KEY=pk_live_51... (or pk_test_51... for testing)
   ```

### ⚠️ **CRITICAL**: Make sure you're using **matching** test/live keys!
- If backend uses `sk_test_...`, frontend must use `pk_test_...`
- If backend uses `sk_live_...`, frontend must use `pk_live_...`

---

## 🔍 **STEP 2: CHECK BACKEND LOGS**

### Render Logs
1. Go to Render Dashboard → Your service → **Logs**
2. Look for these error messages:
   ```
   ❌ "STRIPE_SECRET_KEY environment variable is not properly configured"
   ❌ "Stripe not configured - cannot process payment"
   ❌ "Failed to create Stripe customer"
   ❌ "Failed to create subscription"
   ```

### Common Issues:
- **Missing STRIPE_SECRET_KEY**: Add it to Render environment variables
- **Wrong key format**: Must start with `sk_test_` or `sk_live_`
- **Spaces in key**: Copy key exactly without extra spaces

---

## 🔍 **STEP 3: TEST WITH STRIPE TEST MODE FIRST**

### Use Test Keys
```bash
# Backend (Render)
STRIPE_SECRET_KEY=sk_test_51ABC123...
STRIPE_WEBHOOK_SECRET=whsec_test_123...

# Frontend (Vercel)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_51ABC123...
```

### Test Cards
- **Success**: `4242 4242 4242 4242`
- **Expiry**: `12/25` (any future date)
- **CVC**: `123` (any 3 digits)

---

## 🔍 **STEP 4: CHECK STRIPE DASHBOARD**

### Verify Account Status
1. Go to **https://dashboard.stripe.com**
2. Check if account is **activated** (not restricted)
3. Verify **business verification** is complete
4. Check **API keys** are visible and accessible

### Test API Keys
1. In Stripe Dashboard → **Developers** → **API keys**
2. Click **"Test your integration"**
3. Try a simple API call to verify keys work

---

## 🔍 **STEP 5: MANUAL API TEST**

### Test Backend Directly
Use this curl command to test your backend:

```bash
curl -X POST https://your-backend-url.onrender.com/api/stripe/process-payment \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 9900,
    "currency": "usd",
    "customer_email": "test@example.com",
    "card": {
      "number": "4242424242424242",
      "exp_month": 12,
      "exp_year": 2025,
      "cvc": "123",
      "name": "Test User"
    }
  }'
```

### Expected Response
```json
{
  "success": true,
  "payment_method_id": "pm_1ABC123..."
}
```

### Error Response
```json
{
  "error": "Payment system not configured"
}
```

---

## 🔧 **FIXES APPLIED**

### ✅ **Fixed API Call Issue**
- Changed from `fetch()` to `api.post()` for proper backend communication
- Fixed relative URL issue that was causing empty responses

### ✅ **Fixed Amount Mismatch**
- Frontend now sends `9900` cents ($99.00) to match backend
- Previously was `10000` cents ($100.00) causing confusion

### ✅ **Added Better Error Handling**
- Backend now returns proper JSON error responses
- No more empty responses that cause JSON parsing errors

---

## 🚀 **TESTING STEPS**

### 1. **Redeploy Both Services**
```bash
# Frontend (Vercel) - trigger new deployment
# Backend (Render) - should auto-deploy with new code
```

### 2. **Test Registration Flow**
1. Go to your registration page
2. Fill out form with test data
3. Use test card: `4242 4242 4242 4242`
4. Check browser console for errors
5. Check Render logs for backend errors

### 3. **Check Stripe Dashboard**
1. Go to **Customers** - should see new customer
2. Go to **Subscriptions** - should see new subscription
3. Go to **Payments** - should see successful payment

---

## 🚨 **STILL HAVING ISSUES?**

### Check These Common Problems:

**1. CORS Issues**
- Error: "Access to fetch blocked by CORS"
- Fix: Verify frontend domain is in backend CORS config

**2. Network Issues**
- Error: "Failed to fetch"
- Fix: Check if backend is running and accessible

**3. Stripe Account Issues**
- Error: "Invalid API key"
- Fix: Verify Stripe account is activated and keys are correct

**4. Environment Variable Issues**
- Error: "Payment system not configured"
- Fix: Double-check all environment variables are set correctly

### Get Help:
1. **Check Render logs** for backend errors
2. **Check browser console** for frontend errors
3. **Check Stripe Dashboard** for payment status
4. **Test with curl** to isolate frontend vs backend issues

---

## ✅ **SUCCESS INDICATORS**

You'll know it's working when:
- ✅ No JSON parsing errors
- ✅ Registration completes successfully
- ✅ User appears in your database
- ✅ Customer appears in Stripe Dashboard
- ✅ Subscription is created in Stripe
- ✅ User can log in and access dashboard

---

**The fixes have been applied to your code. Redeploy and test!** 🚀 