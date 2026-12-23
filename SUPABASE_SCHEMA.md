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
| `order_items` | Order line items; price/name are populated from the catalog on insert |
| `quotes` | Business quotations linked to a conversation |
| `reviews` | One review per user per business |
| `favorites` | User-saved businesses |
| `notifications` | Private in-app notifications |

## Security

- RLS is enabled on all 15 public tables.
- Client privileges were reset to least-privilege grants after initial schema creation.
- Users can read/update only their own profile.
- Public users can read published business listings, active catalog items, active categories, and reviews.
- Business owners can manage only their own businesses and catalog.
- Conversation messages are readable/writable only by the customer and the owner of the addressed business.
- Group messages require group membership (or being the group creator).
- Customers and business owners have separate access to orders and quotes.
- Notification reads/updates are restricted to the recipient.
- No service-role key is included in client configuration.

## Realtime and storage

Realtime publication tables:
- `public.messages`
- `public.group_messages`
- `public.orders`

Storage bucket:
- `business-assets` (public image reads; image upload/update/delete requires an authenticated user's UID as the first object path folder).

## Seed data policy

Only generic categories are seeded:
IT & Software, Construction & Facility, Retail & Wholesale, Food & Beverage, Logistics & Transport, Home & Repair, Professional Services, Other Businesses.

There are currently **zero business, profile, message, group, order, quote, review, and favorite records**. This is intentional: no sample preview businesses or chats are presented as real customers.

## Applied Supabase migration history

1. `20261223045915_trueapp_business_core_schema`
2. `20261223050004_trueapp_business_write_security`
3. `20261223050055_trueapp_business_least_privilege_grants`

The database is live. Keep future schema changes in version-controlled SQL migrations before applying them to hosted environments.
