
import time
from decimal import Decimal, ROUND_HALF_UP
from typing import TypedDict

import httpx
from fastapi import HTTPException, status


# TEMPORARY TEST SETTING
# Set to True to make shipping free for all destinations.
# Set to False to restore the original shipping policy.
FREE_SHIPPING_TEST_MODE = True


NIGERIA_SHIPPING_FEE = Decimal("8000.00")
INTERNATIONAL_SHIPPING_FEE_USD = Decimal("15.00")

EXCHANGE_RATE_URL = "https://open.er-api.com/v6/latest/NGN"

CACHE_TTL_SECONDS = 3600
MAX_STALE_SECONDS = 86400


class ExchangeRateCache(TypedDict):
    usd_rate: Decimal | None
    expires_at: float
    fetched_at: float


_exchange_rate_cache: ExchangeRateCache = {
    "usd_rate": None,
    "expires_at": 0.0,
    "fetched_at": 0.0,
}


async def get_usd_ngn_rate() -> Decimal:
    """
    Return the cached USD/NGN exchange rate.

    Refresh after one hour.
    If refreshing fails, reuse the last successful
    rate for a maximum of 24 hours.
    """

    current_time = time.monotonic()

    cached_rate = _exchange_rate_cache["usd_rate"]
    expires_at = _exchange_rate_cache["expires_at"]
    fetched_at = _exchange_rate_cache["fetched_at"]

    if cached_rate is not None and current_time < expires_at:
        return cached_rate

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(EXCHANGE_RATE_URL)
            response.raise_for_status()
            data = response.json()

        if data.get("result") != "success":
            raise ValueError("Invalid exchange-rate response.")

        usd_rate = Decimal(str(data["rates"]["USD"]))

        if not usd_rate.is_finite() or usd_rate <= 0:
            raise ValueError("Invalid USD exchange rate.")

        _exchange_rate_cache["usd_rate"] = usd_rate
        _exchange_rate_cache["expires_at"] = (
            current_time + CACHE_TTL_SECONDS
        )
        _exchange_rate_cache["fetched_at"] = current_time

        return usd_rate

    except (
        httpx.HTTPError,
        KeyError,
        ValueError,
        ArithmeticError,
    ) as exc:

        if (
            cached_rate is not None
            and current_time - fetched_at <= MAX_STALE_SECONDS
        ):
            return cached_rate

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Shipping exchange rate is temporarily unavailable.",
        ) from exc


async def get_shipping_fee(country: str) -> Decimal:
    """
    Calculate shipping in NGN.

    Test mode: Free shipping for every destination.

    Normal mode:
    Nigeria: NGN 8,000
    Benin Republic: NGN 8,000
    Other countries: USD 15 converted to NGN.
    """

    # TEMPORARY: Skip all shipping charges during Paystack testing.
    if FREE_SHIPPING_TEST_MODE:
        return Decimal("0.00")

    normalized_country = country.strip().lower()

    if normalized_country in {"nigeria", "ng"}:
        return NIGERIA_SHIPPING_FEE

    if normalized_country in {
        "benin",
        "benin republic",
        "republic of benin",
    }:
        return NIGERIA_SHIPPING_FEE

    usd_rate = await get_usd_ngn_rate()

    shipping_fee = INTERNATIONAL_SHIPPING_FEE_USD / usd_rate

    return shipping_fee.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )
