# Razorpay Test Mode

The existing Study Plan Plus price remains ₹259 for 30 days. The backend creates orders for 25,900 paise. Test credits and access are stored separately from manually approved plan access. A verified purchase adds 10 test interview credits by default. A new interview consumes one available test credit. Free interview access remains available after credits run out.

## Configuration

Keep these variables in `server/.env` or your backend's secret environment settings.

```env
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
RAZORPAY_TEST_PLAN_CREDITS=10
```

Use the test key pair already generated in the Razorpay dashboard. Set the webhook secret to a separate random secret you also configure in the dashboard. Never put secrets in a Vite variable or commit the .env file.

In the Razorpay Test Mode dashboard, configure a public HTTPS webhook URL ending in `/api/checkout/webhook`, with the same webhook secret, and subscribe to `payment.captured` and `payment.failed`. A localhost URL cannot receive provider webhooks. Enable automatic capture in the Razorpay test settings. For local webhook testing, use an HTTPS tunnel you control and configure its URL in the dashboard.

The application rejects live keys. For a deployed backend running with `NODE_ENV=production`, set `RAZORPAY_TEST_CHECKOUT_ENABLED=true` only in a dedicated test environment. Test access is ignored without this opt-in. Use a separate test database and test deployment.

## Run

```powershell
cd server
npm install
npm start
```

In a second terminal run `cd client; npm run dev` from the repository root. Set `VITE_API_URL` in the client environment to the actual backend URL if it differs from the default. Add the deployed frontend origin to `CLIENT_ORIGINS` on the backend when needed.

## Verification

```powershell
cd server
npm test
npm run test:checkout:smoke
npm run test:checkout:grant
```

The smoke command expects the backend at `http://127.0.0.1:5097` by default. Set `CHECKOUT_SMOKE_URL` to your local backend URL. It creates one Razorpay test order and a temporary database user, then removes its database records. The grant test uses a simulated provider and temporary MongoDB records to check concurrent callback and webhook deduplication. Neither completes a real payment.

To complete the end-to-end browser check, sign in with a test account, open Plans, choose Test Razorpay checkout and use Razorpay's test payment method. Confirm the billing history, access expiry and credit balance. Also test cancellation and a failed payment.
