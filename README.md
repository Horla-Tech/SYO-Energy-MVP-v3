# SYO-Energy-MVP-v3

## SYO Shop integration

The customer-facing equipment catalogue is available at `/shop`. It reads only active, published products from the shared SYO Supabase project and displays SYO selling prices only when the price status is `syo_confirmed`. Supplier reference prices and procurement costs are not requested by the public catalogue.

For the Cloudflare build environment, configure:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

The shop is WhatsApp-first. Product enquiries use the WhatsApp number saved in QuoteBuilder Shop & stock settings and open a pre-filled product enquiry. Customers are asked to confirm availability. The shop intentionally shows an empty catalogue until products have been reviewed, assigned customer-facing prices and explicitly published in QuoteBuilder.


The public storefront uses the Supabase publishable key in the `apikey` header only. It does not send this non-JWT key as an Authorization bearer token. Public product reads are limited by database grants and RLS to active and published product rows and approved public columns.
