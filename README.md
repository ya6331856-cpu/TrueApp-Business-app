# TrueApp Business

TrueApp Business is a mobile-first business discovery and communication app. The Android shell packages the original six design-preview screens without editing their source HTML:

- Chats — `Main.dc.html`
- Discover — `Discover.dc.html`
- Groups — `Groups.dc.html`
- Orders — `Orders.dc.html`
- Business profile — `Profile.dc.html`
- Business chat — `Chat.dc.html`

## Android app

- Native Android host: `app/src/main/java/com/trueappbusiness/app/MainActivity.java`
- Build-time screen packager: `scripts/prepare_android_web.py`
- Runtime/data integration: `mobile/runtime/app.js`
- Android project: Gradle / Android Gradle Plugin; build runs in GitHub Actions.
- Packaged pages are served with AndroidX WebViewAssetLoader at `https://appassets.androidplatform.net/assets/www/` to retain a secure HTTPS-style origin for Supabase network calls.
- The original `*.dc.html` screen files are not rewritten. Responsive overrides and the runtime script are added only to generated APK copies.

## Supabase backend

- Project: `TrueApp Business`
- Project ref: `hvyvmyzrbhlbnhvpnpgp`
- Region: Mumbai (`ap-south-1`)
- API URL: `https://hvyvmyzrbhlbnhvpnpgp.supabase.co`
- 15 public tables; RLS enabled on every table.
- 44 RLS policies at the last verification.
- 8 generic starter categories.
- Realtime publication: `messages`, `group_messages`, `orders`.
- Storage bucket: `business-assets`; public image reads, uploads restricted to the signed-in user's own UID folder.
- New business registrations default to `pending`; an owner cannot set their own listing to published from the client.
- Current Supabase security, performance, and health advisors: no warning-level findings.

See [SUPABASE_SCHEMA.md](./SUPABASE_SCHEMA.md) for the tables, RLS model, and migrations.

## App behaviour

The client uses the Supabase Auth and REST APIs directly with the publishable key. User sign-up/sign-in, directory/category loading, business listing creation, catalog items, conversations/messages, groups, and order reading are connected to live tables.

A listing remains hidden from public Discover until it is reviewed and changed to `published`. This project intentionally contains no sample customers, businesses, chats, or orders. Only the generic category rows are seeded.

## Build and releases

GitHub Actions workflow: [TrueApp Business Android APK](https://github.com/ya6331856-cpu/TrueApp-Business-app/actions/workflows/android-apk.yml).

The workflow creates an installable Android **debug/sideload APK**, stores an Actions artifact, and attaches it to a GitHub Release. This is not yet a Play Store production-signed build. Production signing, store submission, and device QA remain separate release tasks.

## Client configuration and secrets

The public Supabase URL and publishable key are in `.env.example` for future tooling compatibility. Never add a Supabase secret/service-role key to this repository, the APK, or any `EXPO_PUBLIC_*` / client-side variable.


## Google account connection

The sign-in screen includes **Continue with Google** and uses the Android deep-link callback `trueappbusiness://auth/callback`. Google OAuth is enabled only after the one-time Google Cloud and Supabase provider setup in [GOOGLE_SIGN_IN_SETUP.md](./GOOGLE_SIGN_IN_SETUP.md). No email OTP is used for the Google button, and no Gmail inbox scope is requested.
