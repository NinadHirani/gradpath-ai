# GradPath sandbox checkout — draft, not for production

The only new purchasable offer is a ₹99 prepaid 30-day pass. Existing purchases are not backfilled or cancelled. Annual and live checkout are disabled on this branch.

## Isolated test setup

Apply `008_test_payment_fulfilment.sql` only to a disposable staging project with synthetic data and independently confirmed migration history. Set `GRADPATH_TEST_SUPABASE_URL` to the exact staging URL matching `NEXT_PUBLIC_SUPABASE_URL`, `GRADPATH_CHECKOUT_MODE=test`, `NEXT_PUBLIC_GRADPATH_TEST_CHECKOUT=true`, test-only Razorpay keys, an independent webhook secret and `GRADPATH_TEST_RAZORPAY_ACCOUNT_ID` to the verified test account. Never point these flags at production. Without these settings checkout and webhook fail closed.

Subscribe the staging webhook to payment.captured, order.paid and refund.processed. It validates raw signatures and account identity, fetches current payment state using test credentials and applies it via a service-only transaction. A local reservation is created under an account lock before requesting a provider order. A pending payable order is reused, and duplicate reservations and receipts are blocked. A lost response or incomplete reservation remains held for manual reconciliation; never issue a second order to resolve uncertainty. Reads no longer overwrite the profile tier on expiry, and the reservation allows manual renewal only after a known subscription has expired and no active grant remains. Failed/authorized events do not grant access. A partial refund retains the term; a full refund revokes only its linked subscription. No customer charge, live webhook, or database migration has been performed in this development work.

Run `npm run test:payments` (Node 22.18+ or 24). Apply the SQL fixture using a disposable PostgreSQL instance as described in its header. Run the full application build and tests and verify the actual staging schema before enabling a test provider endpoint.

The test-only GET order-status route requires an authenticated owner and confirms only an active linked grant. Both checkout UIs poll for server confirmation; timeout or loss of connectivity is pending, not success or an instruction to pay again. End-to-end two-account isolation and resuming a pending order still require staging tests.

A branch-only GitHub Actions workflow also runs the payment unit suite and the SQL fixture in a disposable PostgreSQL 16 service with no production credentials, external provider calls, or deployment. The CI fixture passed on the first review run (GitHub Actions 52301113356). An additional branch-only application review workflow runs lockfile installation, existing tests, lint, typecheck and a build without live credentials or deployment; review results separately. The PostgreSQL fixture passes on the first reviewed commit, but the fixture is intentionally a simplified schema, not a migration-upgrade test against real data.

## Release gates still open

- Real staging database test, existing user profile creation and updates, entitlement expiry/renewal, concurrency, migration upgrade and restore; inspect all role and quota-related policies. Test-mode reservation and expiry behavior are covered by the disposable fixture; verify actual staging auth, account projection, and renewal before accepting paid orders.
- Provider test-mode events and refund reconciliation, orphaned order handling, durable rate limits, spending caps, receipts and operational reconciliation. No live keys or real customer data.
- Full Next.js build, existing tests, merchant onboarding, support and refund terms. Review all checkout entry points; no public deployment or live activation.

## Server-side usage allowance (development migration 009)
Apply only to verified disposable/staging schema after 008; not deployed to a hosted project. Active dated subscriptions are authoritative, not profile tier. Existing non-test subscriptions retain legacy unlimited access (except the prior one-study-plan daily budget), pending reconciliation. In sandbox, daily UTC free/test-pass attempt budgets are 5/30 chats, 2/20 document uploads, 1/10 roadmaps, 1/5 study plans, and 3/10 combined new notes, flashcards, quizzes and topic expansions. Cached notes/expansions do not consume attempts. These are proposed test limits, not approved live terms.
- Valid new requests atomically reserve before expensive work; unsuccessful provider work after reservation still counts. No client-controlled deduction or refund. This is about usage counters, not monetary refunds.
- Privileged RPCs require the server service role; database errors fail closed. Expensive routes require real authenticated identity, including local dev when using these routes. Existing users with profile-only paid claims need reconciliation before migration.
- Document study generation and new study plans verify ownership; topic notes verify the parent plan before reading cache.
- Release gates remain: test against actual schema and auth in staging, inspect remaining expensive routes (career, PYQ, and others), provider-wide budgets/shared rate limit, failure recovery and real sandbox checkout/refund. Existing paid access is not an entitlement to a new commercial plan.

## Additional review gates: career, sandbox, past-paper pilot
- Career simulation shares roadmap attempts; career bridge plans share study-plan attempts; Copilot project generation, sandbox prompt builder, new past-paper extraction and each 1–5 answer batch share study resource attempts. Past-paper upload shares the document attempt budget. These are provisional test-mode cost controls, not final commercial promises.
- Uploaded papers and derived jobs are scoped to the authenticated UUID (not the supplied job ID alone); status, extraction, clustering, analysis, generation, export and explicit deletion all check owner storage. The in-process pilot bounds uploads to five papers / 4 MiB, eight users per process, two jobs / 8 MiB per user, 200 extracted questions and five answer generations per request. Jobs expire after an hour and are pruned on subsequent access; a restart or a different worker loses the temporary job. Do not use real sensitive uploads or launch this across serverless instances until replaced by durable owner-scoped storage and tested retention/deletion.
- Shared PYQ catalogue remains off unless source rights and dataset privacy are separately reviewed. Cron now fails closed without a configured secret. No actual provider calls, live keys, database migration, or deployment occurred in these checks.
