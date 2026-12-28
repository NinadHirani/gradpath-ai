# GradPath checkout baseline — draft, not for production

This branch introduces a single 30-day ₹99 offer and suspends new annual purchases. It does not migrate, cancel, or change existing purchases.

**No live checkout. Do not register this branch as a webhook endpoint.** For isolated staging tests only, configure a separate Supabase project containing synthetic accounts, set `GRADPATH_TEST_SUPABASE_URL` to its exact URL (matching `NEXT_PUBLIC_SUPABASE_URL`), set `GRADPATH_CHECKOUT_MODE=test`, `NEXT_PUBLIC_GRADPATH_TEST_CHECKOUT=true`, and configure test-only Razorpay keys and a staging webhook secret. The existing webhook is not yet safe for end-to-end testing; test order creation only. Never reuse a production database, production credentials or customer data. Leave these flags unset by default. Do not deploy this draft branch publicly.

Run `npm run test:payments` on Node 22.18+ or 24. Run the existing test suite and production build before review.

## Remaining release gates

- Implement atomic, idempotent order capture and entitlement updates; align subscription lookup with the ledger and support 30-day expiry. Retain existing annual access and billing history.
- Verify signature independently, check amount/currency/status/order ownership, reject duplicate delivery, handle failed attempts without overwriting a capture, and reconcile partial/full refunds and overlapping entitlements.
- Test in isolated staging with test-provider events and real DB migrations; ensure sandbox payments and entitlements cannot enter production. Add durable rate limits, pending-order reuse, reconciliation, audit logging and operational alerts.
- Review all checkout entry points, terms/refund policy and usage limits; confirm deployment branch.
- No live keys, live orders, customer data changes or production deployment until review and approval.
