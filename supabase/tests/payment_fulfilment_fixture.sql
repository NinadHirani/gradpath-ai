-- Run only on a fresh disposable local database: createdb gradpath_payment_fixture
-- psql -X -v ON_ERROR_STOP=1 -d gradpath_payment_fixture -f supabase/tests/payment_fulfilment_fixture.sql
-- This fixture creates simplified schema/roles; do not run on any hosted project.
\set ON_ERROR_STOP on
DO $$ BEGIN
 IF current_database() <> 'gradpath_payment_fixture' OR EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public') THEN
   RAISE EXCEPTION 'Use a newly created disposable local database named gradpath_payment_fixture';
 END IF;
END $$;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
INSERT INTO auth.users SELECT ('00000000-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid FROM generate_series(1,6) n;
CREATE TABLE public.user_credits (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT current_date,
  chat_messages_used integer NOT NULL DEFAULT 0,
  documents_uploaded integer NOT NULL DEFAULT 0,
  roadmaps_generated integer NOT NULL DEFAULT 0,
  reset_at timestamptz DEFAULT (current_date + interval '1 day'),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id,date)
);
ALTER TABLE public.user_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own credits" ON public.user_credits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own credits" ON public.user_credits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Service role can insert credits" ON public.user_credits FOR INSERT WITH CHECK (true);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.user_credits TO authenticated;
CREATE TABLE public.user_profiles (user_id text PRIMARY KEY, subscription_tier text NOT NULL DEFAULT 'free');
CREATE TABLE public.subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL,
 tier text NOT NULL, status text NOT NULL, billing_cycle text NOT NULL, started_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL, updated_at timestamptz DEFAULT now());
CREATE TABLE public.payments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id text NOT NULL,
 razorpay_order_id text UNIQUE, razorpay_payment_id text UNIQUE, amount numeric NOT NULL, currency text,
 status text, tier_purchased text, metadata jsonb);
GRANT SELECT, INSERT, UPDATE ON public.user_profiles, public.subscriptions, public.payments TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.user_profiles, public.subscriptions, public.payments TO authenticated;
\ir ../migrations/008_test_payment_fulfilment.sql
\ir ../migrations/009_server_feature_quotas.sql
INSERT INTO public.user_profiles VALUES ('00000000-0000-4000-8000-000000000001','free');
INSERT INTO public.payments(user_id, razorpay_order_id, amount, currency, status, tier_purchased, metadata)
 VALUES ('00000000-0000-4000-8000-000000000001','order_fixture1',99,'INR','created','premium_monthly','{"mode":"test","offer_version":1,"duration_days":30}');
SET ROLE service_role;
SELECT public.gradpath_apply_test_payment('evt_capture','order_fixture1','pay_fixture1',9900,0);
SELECT public.gradpath_apply_test_payment('evt_capture','order_fixture1','pay_fixture1',9900,0);
SELECT public.gradpath_apply_test_payment('evt_paid','order_fixture1','pay_fixture1',9900,0);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.subscriptions) <> 1 OR (SELECT subscription_tier FROM public.user_profiles) <> 'pro' THEN RAISE EXCEPTION 'Capture/replay failed'; END IF;
 IF (SELECT expires_at - started_at FROM public.subscriptions) <> interval '30 days' THEN RAISE EXCEPTION 'Wrong duration'; END IF;
END $$;
SELECT public.gradpath_apply_test_payment('evt_partial','order_fixture1','pay_fixture1',9900,100);
DO $$ BEGIN IF (SELECT status FROM public.subscriptions) <> 'active' THEN RAISE EXCEPTION 'Partial refund revoked access'; END IF; END $$;
INSERT INTO public.subscriptions(user_id,tier,status,billing_cycle,started_at,expires_at) VALUES ('00000000-0000-4000-8000-000000000001','premium','active','annual',now(),now()+interval '1 year');
SELECT public.gradpath_apply_test_payment('evt_refunded','order_fixture1','pay_fixture1',9900,9900);
SELECT public.gradpath_apply_test_payment('evt_delayed','order_fixture1','pay_fixture1',9900,0);
DO $$ BEGIN
 IF (SELECT status FROM public.payments) <> 'refunded' OR (SELECT count(*) FROM public.subscriptions WHERE status='active') <> 1 OR (SELECT subscription_tier FROM public.user_profiles) <> 'premium' THEN RAISE EXCEPTION 'Refund affected other grant or delayed capture resurrected access'; END IF;
END $$;
INSERT INTO public.payments(user_id, razorpay_order_id, amount, currency, status, tier_purchased, metadata)
 VALUES ('00000000-0000-4000-8000-000000000001','order_fixture2',99,'INR','created','premium_monthly','{"mode":"test","offer_version":1,"duration_days":30}');
SELECT public.gradpath_apply_test_payment('evt_early_refund','order_fixture2','pay_fixture2',9900,9900);
SELECT public.gradpath_apply_test_payment('evt_late_capture','order_fixture2','pay_fixture2',9900,0);
DO $$ BEGIN IF (SELECT count(*) FROM public.subscriptions) <> 2 THEN RAISE EXCEPTION 'Refund-before-capture granted access'; END IF; END $$;
-- A current grant prevents reservation. An expired known subscription allows manual renewal.
DO $$ BEGIN
  BEGIN
    PERFORM public.gradpath_reserve_test_order('00000000-0000-4000-8000-000000000001','gp_00000000-0000-4000-8000-000000000001');
    RAISE EXCEPTION 'Active account reserved another order' USING ERRCODE='P0002';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
END $$;
INSERT INTO public.user_profiles VALUES ('00000000-0000-4000-8000-000000000002','pro');
INSERT INTO public.subscriptions(user_id,tier,status,billing_cycle,started_at,expires_at)
 VALUES ('00000000-0000-4000-8000-000000000002','pro','active','monthly',now()-interval '31 days',now()-interval '1 day');
DO $$
DECLARE reservation uuid;
BEGIN
  reservation := public.gradpath_reserve_test_order('00000000-0000-4000-8000-000000000002','gp_00000000-0000-4000-8000-000000000002');
  IF NOT EXISTS (SELECT 1 FROM public.payments WHERE id=reservation AND status='created' AND razorpay_order_id IS NULL
    AND amount=99 AND metadata->>'receipt'='gp_00000000-0000-4000-8000-000000000002') THEN
    RAISE EXCEPTION 'Reservation before provider contact failed';
  END IF;
  BEGIN
    PERFORM public.gradpath_reserve_test_order('00000000-0000-4000-8000-000000000002','gp_00000000-0000-4000-8000-000000000003');
    RAISE EXCEPTION 'Duplicate pending reservation' USING ERRCODE='P0002';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
END $$;
INSERT INTO public.user_profiles VALUES ('00000000-0000-4000-8000-000000000003','pro');
DO $$ BEGIN
  BEGIN
    PERFORM public.gradpath_reserve_test_order('00000000-0000-4000-8000-000000000003','gp_00000000-0000-4000-8000-000000000004');
    RAISE EXCEPTION 'Unreconciled legacy account reserved order' USING ERRCODE='P0002';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
END $$;
RESET ROLE;
SET ROLE authenticated;
DO $$ BEGIN
 IF has_function_privilege(current_user,'public.gradpath_apply_test_payment(text,text,text,integer,integer)','EXECUTE') OR has_function_privilege(current_user,'public.gradpath_reserve_test_order(text,text)','EXECUTE') THEN RAISE EXCEPTION 'RPC exposed'; END IF;
 IF has_table_privilege(current_user,'public.subscriptions','INSERT') THEN RAISE EXCEPTION 'Subscriptions writable'; END IF;
 BEGIN
  UPDATE public.user_profiles SET subscription_tier='pro';
  RAISE EXCEPTION 'Tier update unexpectedly succeeded' USING ERRCODE='P0002';
 EXCEPTION WHEN raise_exception THEN NULL;
 END;
END $$;
RESET ROLE;
SELECT 'fixture passed' AS result;

-- Quota check (all identities and payment events are synthetic).
INSERT INTO public.user_profiles VALUES
 ('00000000-0000-4000-8000-000000000004','free'),
 ('00000000-0000-4000-8000-000000000005','free'),
 ('00000000-0000-4000-8000-000000000006','free');
INSERT INTO public.user_credits(user_id,date,chat_messages_used)
 VALUES ('00000000-0000-4000-8000-000000000004',(now() AT TIME ZONE 'UTC')::date-1,5);
SET ROLE service_role;
DO $$
DECLARE
 free_user uuid := '00000000-0000-4000-8000-000000000004';
 sandbox_user uuid := '00000000-0000-4000-8000-000000000005';
 legacy_user uuid := '00000000-0000-4000-8000-000000000001';
 result jsonb;
BEGIN
 IF public.gradpath_read_entitlement(legacy_user)->>'quotaPlan' <> 'legacy' THEN RAISE EXCEPTION 'Legacy grant lost'; END IF;
 IF public.gradpath_read_entitlement('00000000-0000-4000-8000-000000000002')->>'quotaPlan' <> 'free' THEN RAISE EXCEPTION 'Expired grant accepted'; END IF;
 IF public.gradpath_read_entitlement('00000000-0000-4000-8000-000000000003')->>'quotaPlan' <> 'free' THEN RAISE EXCEPTION 'Unverified profile grant accepted'; END IF;
 result := public.gradpath_feature_quota(legacy_user,'chat_messages',true);
 IF result->>'allowed' <> 'true' OR result->>'limit' IS NOT NULL THEN RAISE EXCEPTION 'Legacy access changed'; END IF;
 IF public.gradpath_feature_quota(legacy_user,'study_plans_generated',true)->>'allowed' <> 'true' OR public.gradpath_feature_quota(legacy_user,'study_plans_generated',true)->>'allowed' <> 'false' THEN RAISE EXCEPTION 'Legacy study limit changed'; END IF;
 result := public.gradpath_feature_quota(free_user,'chat_messages',false);
 IF result->>'used' <> '0' OR result->>'remaining' <> '5' OR (SELECT count(*) FROM public.user_credits WHERE user_id=free_user) <> 1 THEN RAISE EXCEPTION 'Read mutated counter or previous day not reset'; END IF;
 FOR i IN 1..5 LOOP
   result := public.gradpath_feature_quota(free_user,'chat_messages',true);
   IF result->>'allowed' <> 'true' OR (result->>'used')::int <> i THEN RAISE EXCEPTION 'Reservation failed'; END IF;
 END LOOP;
 IF public.gradpath_feature_quota(free_user,'chat_messages',true)->>'allowed' <> 'false' THEN RAISE EXCEPTION 'Free cap exceeded'; END IF;
 IF public.gradpath_feature_quota(free_user,'documents_uploaded',true)->>'remaining' <> '1' THEN RAISE EXCEPTION 'Independent feature failed'; END IF;
 INSERT INTO public.payments(user_id,razorpay_order_id,amount,currency,status,tier_purchased,metadata)
 VALUES(sandbox_user::text,'order_fixture_quota',99,'INR','created','premium_monthly','{"mode":"test","offer_version":1,"duration_days":30}');
 PERFORM public.gradpath_apply_test_payment('evt_quota_capture','order_fixture_quota','pay_fixture_quota',9900,0);
 IF public.gradpath_read_entitlement(sandbox_user)->>'quotaPlan' <> 'sandbox' THEN RAISE EXCEPTION 'Sandbox entitlement missing'; END IF;
 FOR i IN 1..30 LOOP
   result := public.gradpath_feature_quota(sandbox_user,'chat_messages',true);
   IF result->>'allowed' <> 'true' OR (result->>'used')::int <> i THEN RAISE EXCEPTION 'Sandbox reservation failed'; END IF;
 END LOOP;
 IF public.gradpath_feature_quota(sandbox_user,'chat_messages',true)->>'allowed' <> 'false' THEN RAISE EXCEPTION 'Sandbox cap exceeded'; END IF;
 IF public.gradpath_feature_quota(sandbox_user,'topic_notes_generated',false)->>'limit' <> '10' THEN RAISE EXCEPTION 'Sandbox resource cap wrong'; END IF;
 PERFORM public.gradpath_apply_test_payment('evt_quota_refund','order_fixture_quota','pay_fixture_quota',9900,9900);
 result := public.gradpath_feature_quota(sandbox_user,'chat_messages',false);
 IF result->>'quotaPlan' <> 'free' OR result->>'allowed' <> 'false' OR result->>'used' <> '30' THEN RAISE EXCEPTION 'Refund failed to revoke access safely'; END IF;
 BEGIN
     PERFORM public.gradpath_feature_quota(free_user,'not_a_feature',true);
     RAISE EXCEPTION 'Unknown feature allowed' USING ERRCODE='P0002';
 EXCEPTION WHEN raise_exception THEN NULL;
 END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
DO $$ BEGIN
 IF has_function_privilege(current_user,'public.gradpath_feature_quota(uuid,text,boolean)','EXECUTE') OR has_function_privilege(current_user,'public.gradpath_read_entitlement(uuid)','EXECUTE') THEN RAISE EXCEPTION 'Privileged quota RPC exposed'; END IF;
 IF has_table_privilege(current_user,'public.user_credits','INSERT') OR has_table_privilege(current_user,'public.user_credits','UPDATE') OR has_table_privilege(current_user,'public.user_credits','DELETE') THEN RAISE EXCEPTION 'Client can change credits'; END IF;
 IF (SELECT count(*) FROM public.user_credits) <> 2 THEN RAISE EXCEPTION 'Credit read RLS failed'; END IF;
END $$;
RESET ROLE;
SELECT 'quota fixture passed' AS result;
