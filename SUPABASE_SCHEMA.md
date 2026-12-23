# TrueApp Business — Supabase data model

Project reference: `hvyvmyzrbhlbnhvpnpgp`  
Region: `ap-south-1` (Mumbai)  
API: `https://hvyvmyzrbhlbnhvpnpgp.supabase.co`

## Deployed tables

| Table | Purpose |
|---|---|
| `categories` | Business categories and discovery filters |
| `profiles` | User display name, avatar, and city |
| `businesses` | Business listing, owner, location, verification/listing state |
| `catalog_items` | Products and services offered by businesses |
| `conversations` | Customer-to-business conversations |
| `messages` | Private conversation messages |
| `business_groups` | Public/private business community groups |
| `group_members` | Group membership |
| `group_messages` | Group chat messages |
| `orders` | Orders between customers and businesses |
| `order_items` | Order line items; name/price are populated from the catalog on insert |
| `quotes` | Business quotations linked to a conversation |
| `reviews` | One review per user per business |
| `favorites` | User-saved businesses |
| `notifications` | Private in-app notifications |

## Security

- RLS is enabled on all 15 public tables.
- Client privileges are least-privilege; the client never receives a service-role key.
- Users can read/update only their own profile.
- Public users can read published business listings, active catalog items, active categories, and reviews.
- Business owners can manage only their own businesses and catalog.
- New business rows default to `pending`; listing status cannot be set by the mobile client.
- Conversation messages are readable/writable only by the customer and the owner of the addressed business.
- Group messages require group membership or group-creator status.
- Customers and business owners have separately scoped access to orders and quotes.
- Notifications are private to their recipient.
- Business asset uploads require an authenticated user's UID as the first object path folder.

## Realtime and storage

Realtime publication tables:
- `public.messages`
- `public.group_messages`
- `public.orders`

Storage bucket:
- `business-assets` (public image reads; image upload/update/delete requires the user's UID as the first object path folder).

## Seed data

Only generic categories are seeded:
IT & Software, Construction & Facility, Retail & Wholesale, Food & Beverage, Logistics & Transport, Home & Repair, Professional Services, Other Businesses.

There are currently **zero users, profiles, businesses, messages, groups, orders, quotes, reviews, and favorites**. This is intentional: no preview businesses or conversations are presented as real customers.

## Applied migration history

1. `20261223045915_trueapp_business_core_schema`
2. `20261223050004_trueapp_business_write_security`
3. `20261223050055_trueapp_business_least_privilege_grants`
4. `20261223051505_trueapp_group_membership_rls_and_profile_write`
5. `202612230521xx_trueapp_business_pending_listing_default` (hosted migration version shown by Supabase migration history)

Keep future schema changes in version-controlled SQL migrations before applying them to hosted environments.
