-- Development/staging only. Apply after 008, on verified schema; no provider calls.
BEGIN;
ALTER TABLE public.user_credits
  ADD COLUMN IF NOT EXISTS study_plans_generated_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS topic_notes_generated_used integer NOT NULL DEFAULT 0;
DROP POLICY IF EXISTS "Users can insert own credits" ON public.user_credits;
DROP POLICY IF EXISTS "Users can update own credits" ON public.user_credits;
DROP POLICY IF EXISTS "Service role can insert credits" ON public.user_credits;
REVOKE INSERT, UPDATE, DELETE ON public.user_credits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_credits TO service_role;

CREATE FUNCTION public.gradpath_read_entitlement(p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  selected public.subscriptions%ROWTYPE;
  legacy boolean;
  prior boolean;
BEGIN
  SELECT * INTO selected FROM public.subscriptions
    WHERE user_id = p_user_id AND status = 'active' AND expires_at > now()
      AND started_at <= now() AND tier IN ('premium', 'pro')
    ORDER BY CASE tier WHEN 'pro' THEN 1 ELSE 0 END DESC, expires_at DESC LIMIT 1;
  IF FOUND THEN
    SELECT EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.user_id = p_user_id AND s.status = 'active' AND s.expires_at > now()
        AND s.started_at <= now() AND s.tier IN ('premium','pro')
        AND NOT EXISTS (SELECT 1 FROM public.gradpath_test_payment_grants g WHERE g.subscription_id = s.id)
    ) INTO legacy;
    RETURN jsonb_build_object('tier', selected.tier, 'status','active', 'expiresAt', selected.expires_at,
      'billingCycle', selected.billing_cycle, 'quotaPlan', CASE WHEN legacy THEN 'legacy' ELSE 'sandbox' END);
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = p_user_id) OR
    EXISTS (SELECT 1 FROM public.user_profiles WHERE user_id = p_user_id::text
      AND subscription_tier IS DISTINCT FROM 'free') INTO prior;
  RETURN jsonb_build_object('tier','free','status',CASE WHEN prior THEN 'expired' ELSE 'active' END,'quotaPlan','free');
END;
$$;
REVOKE ALL ON FUNCTION public.gradpath_read_entitlement(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gradpath_read_entitlement(uuid) TO service_role;

CREATE FUNCTION public.gradpath_feature_quota(p_user_id uuid, p_feature text, p_reserve boolean)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  entitlement jsonb;
  quota_plan text;
  counter_col text;
  daily_limit integer;
  used integer;
  utc_day date := (now() AT TIME ZONE 'UTC')::date;
  next_reset timestamptz := ((utc_day + 1)::timestamp AT TIME ZONE 'UTC');
BEGIN
  IF p_user_id IS NULL OR p_reserve IS NULL THEN RAISE EXCEPTION 'Invalid quota request'; END IF;
  CASE p_feature
    WHEN 'chat_messages' THEN counter_col := 'chat_messages_used'; daily_limit := 5;
    WHEN 'documents_uploaded' THEN counter_col := 'documents_uploaded'; daily_limit := 2;
    WHEN 'roadmaps_generated' THEN counter_col := 'roadmaps_generated'; daily_limit := 1;
    WHEN 'study_plans_generated' THEN counter_col := 'study_plans_generated_used'; daily_limit := 1;
    WHEN 'topic_notes_generated' THEN counter_col := 'topic_notes_generated_used'; daily_limit := 3;
    ELSE RAISE EXCEPTION 'Invalid quota feature';
  END CASE;
  -- Same account lock as payment fulfilment. For a missing profile the credit row still locks.
  PERFORM 1 FROM public.user_profiles WHERE user_id = p_user_id::text FOR UPDATE;
  entitlement := public.gradpath_read_entitlement(p_user_id);
  quota_plan := entitlement->>'quotaPlan';
  IF quota_plan = 'legacy' AND p_feature <> 'study_plans_generated' THEN
    RETURN entitlement || jsonb_build_object('allowed',true,'used',0,'limit',NULL,'remaining',NULL,'resetAt',next_reset);
  ELSIF quota_plan = 'sandbox' THEN
    daily_limit := CASE p_feature
      WHEN 'chat_messages' THEN 30 WHEN 'documents_uploaded' THEN 20
      WHEN 'roadmaps_generated' THEN 10 WHEN 'study_plans_generated' THEN 5
      WHEN 'topic_notes_generated' THEN 10 END;
  END IF;
  IF p_reserve THEN
    INSERT INTO public.user_credits(user_id,date,reset_at) VALUES (p_user_id,utc_day,next_reset)
      ON CONFLICT (user_id,date) DO NOTHING;
    EXECUTE format('SELECT %I FROM public.user_credits WHERE user_id=$1 AND date=$2 FOR UPDATE', counter_col)
      INTO STRICT used USING p_user_id,utc_day;
    IF used < 0 THEN RAISE EXCEPTION 'Quota counter needs reconciliation'; END IF;
    IF used < daily_limit THEN
      EXECUTE format('UPDATE public.user_credits SET %I=%I+1 WHERE user_id=$1 AND date=$2',counter_col,counter_col)
        USING p_user_id,utc_day;
      RETURN entitlement || jsonb_build_object('allowed',true,'used',used+1,'limit',daily_limit,
        'remaining',daily_limit-used-1,'resetAt',next_reset);
    END IF;
  ELSE
    EXECUTE format('SELECT %I FROM public.user_credits WHERE user_id=$1 AND date=$2',counter_col)
      INTO used USING p_user_id,utc_day;
    used := coalesce(used,0);
    IF used < 0 THEN RAISE EXCEPTION 'Quota counter needs reconciliation'; END IF;
  END IF;
  RETURN entitlement || jsonb_build_object('allowed',used<daily_limit,'used',used,'limit',daily_limit,
    'remaining',greatest(0,daily_limit-used),'resetAt',next_reset);
END;
$$;
REVOKE ALL ON FUNCTION public.gradpath_feature_quota(uuid,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gradpath_feature_quota(uuid,text,boolean) TO service_role;
COMMIT;
