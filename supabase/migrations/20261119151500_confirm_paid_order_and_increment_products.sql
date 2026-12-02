CREATE OR REPLACE FUNCTION public.confirm_paid_order_and_increment_products(
    p_order_id uuid,
    p_payment_reference text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_item_count integer;
BEGIN
    -- Lock this order so concurrent payment requests cannot count it twice.
    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
      AND payment_reference = p_payment_reference
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order or payment reference not found.';
    END IF;

    -- A previously paid order must never increment product counts again.
    IF v_order.payment_status = 'paid' THEN
        RETURN jsonb_build_object(
            'processed', false,
            'already_processed', true,
            'order_id', v_order.id
        );
    END IF;

    -- Only pending orders with confirmed shipping can be processed.
    IF v_order.payment_status <> 'pending'
       OR v_order.status <> 'pending'
       OR v_order.shipping_confirmed IS NOT TRUE THEN
        RAISE EXCEPTION 'Order is not eligible for payment confirmation.';
    END IF;

    -- Do not mark an order paid if it has no order items.
    SELECT COUNT(*)
    INTO v_item_count
    FROM public.order_items
    WHERE order_id = p_order_id;

    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'Cannot confirm an order without order items.';
    END IF;

    -- Mark the order paid.
    UPDATE public.orders
    SET
        payment_status = 'paid',
        status = 'processing',
        updated_at = now()
    WHERE id = p_order_id;

    -- Add the actual purchased quantities to each product.
    UPDATE public.products AS p
    SET
        orders_count = p.orders_count + item_totals.quantity,
        updated_at = now()
    FROM (
        SELECT
            product_id,
            SUM(quantity)::integer AS quantity
        FROM public.order_items
        WHERE order_id = p_order_id
        GROUP BY product_id
    ) AS item_totals
    WHERE p.id = item_totals.product_id;

    RETURN jsonb_build_object(
        'processed', true,
        'already_processed', false,
        'order_id', p_order_id
    );
END;
$$;

-- Only the trusted backend service role may execute this function.
REVOKE ALL ON FUNCTION public.confirm_paid_order_and_increment_products(uuid, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.confirm_paid_order_and_increment_products(uuid, text)
TO service_role;
