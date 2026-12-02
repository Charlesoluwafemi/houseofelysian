
import asyncio

from app.services.shipping_service import get_shipping_fee


async def main():
    nigeria = await get_shipping_fee("Nigeria")
    benin = await get_shipping_fee("Benin Republic")
    international = await get_shipping_fee("United States")

    print("Nigeria shipping:", nigeria, "NGN")
    print("Benin shipping:", benin, "NGN")
    print("International shipping:", international, "NGN")


if __name__ == "__main__":
    asyncio.run(main())
