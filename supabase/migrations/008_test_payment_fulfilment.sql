-- Additive migration; apply to isolated synthetic-account staging first.
-- No legacy purchase/backfill/update and no live checkout activation.
BEGIN;
-- Abort if existing test orders need manual reconciliation; never silently delete.
CREATE UNIQUE INDEX gradpath_one_pending_test_order ON public.payments(user_id)
 WHERE status = 'created' AND metadata->>'mode' = 'test' AND tier_purchased = 'premium_monthly';
CREATE UNIQUE INDEX gradpath_test_receipt_unique ON public.payments ((metadata->>'receipt'))
 WHERE metadata->>'mode' = 'test' AND metadata ? 'receipt';
CREATE TABLE public.gradpath_test_payment_grants (
  payment_id uuid PRIMARY KEY REFERENCES public.payments(id) ON DELETE RESTRICT,
  subscription_id uuid UNIQUE REFERENCES public.subscriptions(id) ON DELETE RESTRICT,
  refunded_paise integer NOT NULL DEFAULT 0 CHECK (refunded_paise BETWEEN 0 AND 9900),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.gradpath_test_payment_events (
  event_id text PRIMARY KEY,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  provider_payment_id text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gradpath_test_payment_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gradpath_test_payment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gradpath_test_payment_grants, public.gradpath_test_payment_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.gradpath_test_payment_grants, public.gradpath_test_payment_events TO service_role;
-- Earlier policies described service-only writes but allowed all roles.
DROP POLICY IF EXISTS "Service role can insert subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Service role can update subscriptions" ON public.subscriptions;
REVOKE INSERT, UPDATE, DELETE ON public.subscriptions FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payments FROM PUBLIC, anon, authenticated;

-- Protect subscription tier on otherwise user-editable profiles; leave ordinary profile fields intact.
CREATE FUNCTION public.gradpath_protect_profile_tier() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.subscription_tier IS DISTINCT FROM 'free' THEN
        RAISE EXCEPTION 'Subscription tier is managed by the server';
      END IF;
    ELSIF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier THEN
      RAISE EXCEPTION 'Subscription tier is managed by the server';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER gradpath_protect_profile_tier BEFORE INSERT OR UPDATE ON public.user_profiles
FOR EACH ROW EXECUTE FUNCTION public.gradpath_protect_profile_tier();


-- Reserve locally before contacting the provider. A lost response is held for
-- reconciliation, not retried with a different payable order.
CREATE FUNCTION public.gradpath_reserve_test_order(p_user_id text, p_receipt text)
RETURNS uuid LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  profile_tier text;
  reservation_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_receipt IS NULL OR p_receipt !~ '^gp_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'Invalid reservation';
  END IF;
  SELECT subscription_tier INTO STRICT profile_tier
    FROM public.user_profiles WHERE user_id = p_user_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.subscriptions
    WHERE user_id = p_user_id::uuid AND status = 'active' AND expires_at > now()) THEN
    RAISE EXCEPTION 'Existing paid access';
  END IF;
  IF profile_tier IS DISTINCT FROM 'free' AND NOT EXISTS
    (SELECT 1 FROM public.subscriptions WHERE user_id = p_user_id::uuid) THEN
    RAISE EXCEPTION 'Account needs entitlement reconciliation';
  END IF;
  INSERT INTO public.payments(user_id, razorpay_order_id, amount, currency, status, tier_purchased, metadata)
    VALUES (p_user_id, NULL, 99, 'INR', 'created', 'premium_monthly',
      jsonb_build_object('mode','test','offer_version',1,'duration_days',30,'receipt',p_receipt))
    RETURNING id INTO reservation_id;
  RETURN reservation_id;
END;
$$;
REVOKE ALL ON FUNCTION public.gradpath_reserve_test_order(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gradpath_reserve_test_order(text,text) TO service_role;

CREATE FUNCTION public.gradpath_apply_test_payment(
  p_event_id text, p_order_id text, p_payment_id text, p_amount_paise integer, p_refunded_paise integer
) RETURNS text LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  purchase public.payments%ROWTYPE;
  grant_row public.gradpath_test_payment_grants%ROWTYPE;
  previous_event public.gradpath_test_payment_events%ROWTYPE;
  new_subscription uuid;
  refund_total integer;
  active_tier text;
BEGIN
  IF p_amount_paise IS DISTINCT FROM 9900 OR p_refunded_paise IS NULL OR p_refunded_paise NOT BETWEEN 0 AND 9900
    OR p_event_id IS NULL OR length(p_event_id) NOT BETWEEN 1 AND 128
    OR p_order_id IS NULL OR p_payment_id IS NULL THEN RAISE EXCEPTION 'Invalid payment inputs'; END IF;
  SELECT * INTO STRICT purchase FROM public.payments WHERE razorpay_order_id = p_order_id FOR UPDATE;
  IF purchase.metadata->>'mode' IS DISTINCT FROM 'test' OR purchase.metadata->>'offer_version' IS DISTINCT FROM '1'
    OR purchase.metadata->>'duration_days' IS DISTINCT FROM '30'
    OR purchase.tier_purchased IS DISTINCT FROM 'premium_monthly' OR purchase.amount IS DISTINCT FROM 99
    OR purchase.currency IS DISTINCT FROM 'INR' OR (purchase.razorpay_payment_id IS NOT NULL AND purchase.razorpay_payment_id <> p_payment_id)
    THEN RAISE EXCEPTION 'Order does not match test offer'; END IF;
  -- Serialize concurrent purchases/refunds for one account.
  PERFORM 1 FROM public.user_profiles WHERE user_id = purchase.user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Missing user profile'; END IF;
  INSERT INTO public.gradpath_test_payment_events(event_id, payment_id, provider_payment_id)
    VALUES (p_event_id, purchase.id, p_payment_id) ON CONFLICT (event_id) DO NOTHING;
  IF NOT FOUND THEN
    SELECT * INTO STRICT previous_event FROM public.gradpath_test_payment_events WHERE event_id = p_event_id;
    IF previous_event.payment_id <> purchase.id OR previous_event.provider_payment_id <> p_payment_id THEN
      RAISE EXCEPTION 'Conflicting event identity';
    END IF;
    RETURN 'duplicate';
  END IF;
  INSERT INTO public.gradpath_test_payment_grants(payment_id) VALUES (purchase.id) ON CONFLICT DO NOTHING;
  SELECT * INTO STRICT grant_row FROM public.gradpath_test_payment_grants WHERE payment_id = purchase.id FOR UPDATE;
  -- Monotonic refund total prevents a delayed capture from resurrecting revoked access.
  refund_total := greatest(grant_row.refunded_paise, p_refunded_paise);
  IF refund_total = 9900 THEN
    IF grant_row.subscription_id IS NOT NULL THEN
      UPDATE public.subscriptions SET status = 'cancelled', updated_at = now() WHERE id = grant_row.subscription_id;
    END IF;
    UPDATE public.payments SET status = 'refunded', razorpay_payment_id = p_payment_id WHERE id = purchase.id;
  ELSE
    IF grant_row.subscription_id IS NULL THEN
      -- Independent fixed 30-day pass. Do not extend any other grant on duplicate events.
      INSERT INTO public.subscriptions(user_id, tier, status, billing_cycle, started_at, expires_at)
        VALUES (purchase.user_id::uuid, 'pro', 'active', 'monthly', now(), now() + interval '30 days') RETURNING id INTO new_subscription;
      UPDATE public.gradpath_test_payment_grants SET subscription_id = new_subscription WHERE payment_id = purchase.id;
    END IF;
    UPDATE public.payments SET status = 'success', razorpay_payment_id = p_payment_id WHERE id = purchase.id;
  END IF;
  UPDATE public.gradpath_test_payment_grants SET refunded_paise = refund_total WHERE payment_id = purchase.id;
  SELECT tier INTO active_tier FROM public.subscriptions WHERE user_id = purchase.user_id::uuid AND status = 'active' AND expires_at > now()
    ORDER BY CASE tier WHEN 'pro' THEN 1 ELSE 0 END DESC, expires_at DESC LIMIT 1;
  IF active_tier IS NOT NULL THEN
    UPDATE public.user_profiles SET subscription_tier = active_tier WHERE user_id = purchase.user_id;
  ELSIF grant_row.subscription_id IS NOT NULL THEN
    -- Only downgrade after revoking a grant we actually created, and never if another active grant exists.
    UPDATE public.user_profiles SET subscription_tier = 'free' WHERE user_id = purchase.user_id AND subscription_tier = 'pro';
  END IF;
  RETURN CASE WHEN refund_total = 9900 THEN 'refunded' ELSE 'granted' END;
END;
$$;
REVOKE ALL ON FUNCTION public.gradpath_apply_test_payment(text,text,text,integer,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gradpath_apply_test_payment(text,text,text,integer,integer) TO service_role;
COMMIT;
