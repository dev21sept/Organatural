# Email (SMTP) Setup

Order confirmation emails (with PDF invoice attached) and shipping notifications use the SMTP settings in `backend/.env`.

## Using Gmail (easiest for testing)

1. Turn on 2-Step Verification on your Google account: https://myaccount.google.com/security
2. Go to https://myaccount.google.com/apppasswords and create an **App Password** (choose "Mail" as the app).
3. Copy the 16-character app password.
4. Update `backend/.env`:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_real_email@gmail.com
   SMTP_PASS=the_16_char_app_password
   FROM_EMAIL="OrgaNatural <your_real_email@gmail.com>"
   ```
5. Restart the backend.

## Using any other SMTP provider (SendGrid, Mailgun, Zoho, etc.)

Just set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` to the values your provider gives you.

## What triggers an email

- **Order placed** → confirmation email with PDF invoice attached, sent to the customer.
- **Order marked "shipped" or "delivered"** in the Admin Panel → status update email sent to the customer.

If SMTP credentials are missing/invalid, the order still goes through — the email failure is only logged to the server console, it never blocks checkout.
