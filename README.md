# SYO-Energy-MVP-v3

## SYO Shop integration

The customer-facing equipment catalogue is available at `/shop`. It reads only active, published products from the shared SYO Supabase project and displays SYO selling prices only when the price status is confirmed. Supplier reference prices and procurement costs are not requested by the public catalogue.

For the Cloudflare build environment, configure:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

The shop is WhatsApp-first. Product enquiries open a pre-filled WhatsApp message and ask SYO to confirm price and availability. The shop intentionally shows an empty catalogue until products have been reviewed, assigned customer-facing prices and explicitly published in QuoteBuilder.
