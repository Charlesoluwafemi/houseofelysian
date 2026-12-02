
-- Track customer order confirmation email delivery.
ALTER TABLE public.orders
ADD COLUMN confirmation_email_status text NOT NULL DEFAULT 'pending',
ADD COLUMN confirmation_email_attempts integer NOT NULL DEFAULT 0,
ADD COLUMN confirmation_email_claimed_at timestamptz,
ADD COLUMN confirmation_email_sent_at timestamptz,
ADD COLUMN confirmation_email_error text;

-- Restrict the allowed email delivery states.
ALTER TABLE public.orders
ADD CONSTRAINT orders_confirmation_email_status_check
CHECK (
    confirmation_email_status IN ('pending', 'sending', 'sent', 'failed')
);

-- Atomically claim an order confirmation email.
CREATE OR REPLACE FUNCTION public.claim_order_confirmation_email(
    p_order_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_claimed integer;
BEGIN
    UPDATE public.orders
    SET
        confirmation_email_status = 'sending',
        confirmation_email_attempts = confirmation_email_attempts + 1,
        confirmation_email_claimed_at = now(),
        confirmation_email_error = NULL
    WHERE id = p_order_id
      AND payment_status = 'paid'
      AND customer_email IS NOT NULL
      AND confirmation_email_sent_at IS NULL
      AND (
          confirmation_email_status IN ('pending', 'failed')
          OR (
              confirmation_email_status = 'sending'
              AND confirmation_email_claimed_at < now() - interval '10 minutes'
          )
      );

    GET DIAGNOSTICS v_claimed = ROW_COUNT;

    RETURN v_claimed > 0;
END;
$$;

-- Record successful delivery.
CREATE OR REPLACE FUNCTION public.mark_order_confirmation_email_sent(
    p_order_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_updated integer;
BEGIN
    UPDATE public.orders
    SET
        confirmation_email_status = 'sent',
        confirmation_email_sent_at = now(),
        confirmation_email_claimed_at = NULL,
        confirmation_email_error = NULL
    WHERE id = p_order_id
      AND confirmation_email_status = 'sending'
      AND confirmation_email_sent_at IS NULL;

    GET DIAGNOSTICS v_updated = ROW_COUNT;

    RETURN v_updated > 0;
END;
$$;

-- Record delivery failure so it can be retried.
CREATE OR REPLACE FUNCTION public.mark_order_confirmation_email_failed(
    p_order_id uuid,
    p_error text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_updated integer;
BEGIN
    UPDATE public.orders
    SET
        confirmation_email_status = 'failed',
        confirmation_email_claimed_at = NULL,
        confirmation_email_error = left(p_error, 1000)
    WHERE id = p_order_id
      AND confirmation_email_status = 'sending'
      AND confirmation_email_sent_at IS NULL;

    GET DIAGNOSTICS v_updated = ROW_COUNT;

    RETURN v_updated > 0;
END;
$$;

-- Only the trusted backend service role may execute these functions.
REVOKE ALL ON FUNCTION public.claim_order_confirmation_email(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.mark_order_confirmation_email_sent(uuid)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.mark_order_confirmation_email_failed(uuid, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_order_confirmation_email(uuid)
TO service_role;

GRANT EXECUTE ON FUNCTION public.mark_order_confirmation_email_sent(uuid)
TO service_role;

GRANT EXECUTE ON FUNCTION public.mark_order_confirmation_email_failed(uuid, text)
TO service_role;
