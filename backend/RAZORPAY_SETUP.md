# Razorpay Setup

1. Go to https://dashboard.razorpay.com and sign up / log in.
2. Switch to **Test Mode** (toggle top-left).
3. Go to **Settings > API Keys > Generate Test Key**.
4. Copy the **Key ID** and **Key Secret**.
5. Open `backend/.env` and replace:
   ```
   RAZORPAY_KEY_ID=rzp_test_placeholder
   RAZORPAY_KEY_SECRET=placeholder_secret_key
   ```
   with your real test keys.
6. Restart the backend (`npm run dev` or `npm start`).
7. Test payments using Razorpay's test cards: https://razorpay.com/docs/payments/payments/test-card-upi-details/
   - Test UPI: `success@razorpay`
   - Test Card: `4111 1111 1111 1111`, any future expiry, any CVV.

When ready to go live, repeat the same steps in **Live Mode** and update `.env` with live keys.
