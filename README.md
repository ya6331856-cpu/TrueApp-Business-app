# TrueApp Business

Business discovery, customer-to-business messaging, groups, catalog, quotes, and order management.

## Supabase backend

- Project: `TrueApp Business`
- Project ref: `hvyvmyzrbhlbnhvpnpgp`
- Region: Mumbai (`ap-south-1`)
- API URL: `https://hvyvmyzrbhlbnhvpnpgp.supabase.co`
- Schema: 15 public tables; RLS enabled on every table.
- Security: least-privilege client grants; no service-role key is used in client code.
- Realtime: `messages`, `group_messages`, and `orders` added to the `supabase_realtime` publication.
- Storage: `business-assets` bucket; public image reads, uploads restricted to a user's own folder.
- Seed data: 8 generic categories only. No demo customers, businesses, messages, or orders were inserted.
- Latest Supabase security/performance/health checks: no warning-level findings.

See [SUPABASE_SCHEMA.md](./SUPABASE_SCHEMA.md).

## Preview source versus an installable app

The current repository contains six design-preview HTML artboards. They are not a React Native, Expo, Flutter, or Android Gradle application. The repository currently has no `package.json`, `app.json`, `eas.json`, Android Gradle wrapper, native Android module, or Supabase client integration.

The HTML artboards also depend on the preview runtime files (React, ReactDOM, and the design-preview support runtime); those files are not currently in the GitHub repository. The ZIP export in the conversation includes them, but that export is still a design preview, not a production mobile app source tree.

The visual markup of the six existing design screens must be preserved. Add native packaging and data/auth integration around them; do not redesign those screens.

## Android release status

**No APK has been built or released yet.** A build/release should only be marked complete after a successful Android build and artifact verification. Do not use static sample preview cards or chat messages as real customer data.

## Local environment

Copy `.env.example` to `.env`. The Supabase publishable key is intended for client-side use with RLS enabled. Never place a Supabase secret/service-role key in this repository, an APK, or any `EXPO_PUBLIC_*` variable.
