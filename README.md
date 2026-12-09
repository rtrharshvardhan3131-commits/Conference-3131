# The SOVEREIGN Summit

Official website and conference platform for **The SOVEREIGN Summit**, the district conference of Rotaract District 3131 for RIY 2026–27, on 13–14 February 2027. The host club has not been announced.

The public site, registration, payments, delegate portal, and administration share one Next.js application and one Supabase database.

## Stack

- Next.js 16 (App Router) and React 19
- TypeScript (strict), Tailwind CSS 4, Supabase Auth/Postgres/Storage
- Zod + React Hook Form
- Easebuzz online payment (primary), manual bank transfer + screenshot as fallback
- Nodemailer SMTP for transactional mail (welcome outbox)

## Early Bird (current public fee)

- Only **Early Bird** is published and open: **₹1,499** (149900 paise).
- Slab 1 / Slab 2 / Final rows remain in the database as `draft` (not selectable or shown publicly).
- `ends_at` may be null (open-ended). Quantity limit null = unlimited.
- Active slab is chosen on the **server** by date and quantity. The wizard shows a read-only line `Early Bird: ₹1,499`.
- **Not eligible:** role `drr_designate`, or `council_member = true`. Enforced in UI, `create_pending_registration`, and a DB trigger. Editable message: `event_settings.early_bird_ineligible_message`.
- Coupons still apply against the Early Bird base on the server.
- Homepage price: set `NEXT_PUBLIC_SHOW_PRICE_ON_HOME=true`.

## Test mode

- `event_settings.registration_open` controls the public gate. Optional env `REGISTRATION_OPEN=false` forces closed.
- When closed, only emails/domains in `event_settings.test_email_allowlist` may register.
- Allowlisted emails while `EASEBUZZ_ENV=test` are stored with `registrations.is_test = true`.
- Dashboard, reports, and exports **exclude** `is_test` by default. Registration CSV: add `?include_test=1` to include them.
- Admin Settings → **Delete test registrations** (type `DELETE TEST`).
- Visible **TEST MODE** banners in the admin desk and on the wizard payment step when `EASEBUZZ_ENV` is not `prod`. Test Easebuzz settlement is not district money.

## Payments

Primary path: Easebuzz hosted checkout. The amount comes from the server. Confirmation requires a verified response hash, a successful Easebuzz Retrieve call, and `confirm_gateway_payment`. A browser redirect alone never marks anyone paid.

Fallback: district bank transfer + screenshot, confirmed only by finance (`approveManualPayment` → `apply_verified_payment`).

Set `EASEBUZZ_KEY`, `EASEBUZZ_SALT`, `EASEBUZZ_ENV=test|prod`, `NEXT_PUBLIC_SITE_URL`, and `CRON_SECRET`. Webhook: `/api/payments/easebuzz/webhook`. Return: `/api/payments/easebuzz/return`.

Hobby-plan Vercel cron runs once daily (`0 3 * * *` Easebuzz reconcile, `15 3 * * *` email outbox). Use admin **Reconcile Easebuzz** for sooner sweeps.

## Welcome email + delegate sign-in

- On payment confirm (Easebuzz or finance), the same DB transaction inserts `email_outbox` type `welcome` with UNIQUE `(registration_id, type)`.
- Sender (`processEmailOutbox`) runs after confirm and via cron `/api/cron/email-outbox`. Failures never roll back payment. Up to 5 attempts with backoff.
- At **send** time: provision a delegate Auth user with a one-time password, email credentials in the welcome template, and require a password change on first sign-in before `/delegate`.
- SMTP env: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_NAME`, `MAIL_FROM_ADDRESS`, `MAIL_REPLY_TO`. Welcome mail is always delivered to the registration email (trial redirect disabled).
- Gmail senders are roughly limited to ~500 messages/day; a domain mailbox with SPF/DKIM/DMARC is more reliable.
- Admin → Communications: outbox list, Resend, Send me a test email, preview at `/admin/communications/preview/welcome`.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Apply SQL in `supabase/migrations` in order (include `20261209100000_early_bird_open_registration.sql`).
3. Create the first committee user in Auth; run `npm run bootstrap:admin`.
4. `npm install && npm run dev`.

## Manual test checklist

1. Eligible Rotaractor completes registration and pays in test mode → receives welcome email → signs in via the link.
2. DRR Designate and council member blocked in UI, API (`APP:early_bird_ineligible`), and DB trigger.
3. Duplicate email/Rotary ID and double-submit (idempotency key) do not create two live registrations.
4. Failed/cancelled Easebuzz returns to retry with data intact.
5. Webhook-only confirmation (tab closed) still enqueues exactly one welcome email.
6. Admin Resend welcome works and is audited.
7. Test registrations excluded from reports and deletable from Settings.

## Checks

```bash
npm test
npm run lint
npm run build
```

## Still needs an external account / ops

- Apply the Early Bird migration on the Supabase project
- Vercel env: Supabase keys, Easebuzz, SMTP/MAIL_*, `CRON_SECRET`, `NEXT_PUBLIC_SHOW_PRICE_ON_HOME=true`, optional `REGISTRATION_OPEN`
- Easebuzz webhook URL on the live host
- Confirm `public/email/summit-logo.png` (copied from the summit logo). District and REIGN logos are under `public/images/`
- Optional: host club name + HTTPS logo URL and support mailbox in Settings
- Set `test_email_allowlist` while soft-testing with registration closed
