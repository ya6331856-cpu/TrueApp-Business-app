# TrueApp Business — Google sign-in setup

The Android app uses **Continue with Google**. This is Google account sign-in through Supabase Auth; it requests only the standard identity scopes `openid`, `email`, and `profile`. It does **not** request access to Gmail inbox contents or messages.

## 1. Create Google OAuth credentials

1. Open [Google Cloud Console — Google Auth Platform](https://console.cloud.google.com/auth/overview).
2. Select or create the Google Cloud project for TrueApp Business.
3. Configure the OAuth consent screen / Branding and add the app name, support email, developer contact, and a privacy-policy URL.
4. Open [Clients](https://console.cloud.google.com/auth/clients) and create an OAuth Client ID with application type **Web application**.
5. Add this exact Authorized redirect URI:

   `https://hvyvmyzrbhlbnhvpnpgp.supabase.co/auth/v1/callback`

6. Save the OAuth Client ID and Client Secret. Do not add them to GitHub, app source files, APK assets, or chat messages.

For an app left in Google's **Testing** audience mode, add the Gmail accounts you want to test under **Test users**. Before public release, complete the Google consent-screen publishing and verification steps Google requires.

## 2. Enable Google in Supabase Auth

1. Open [TrueApp Business → Auth → Sign In / Providers → Google](https://supabase.com/dashboard/project/hvyvmyzrbhlbnhvpnpgp/auth/providers?provider=Google).
2. Turn Google provider ON.
3. Paste the Web application OAuth Client ID and Client Secret into the Google provider fields.
4. Save.

## 3. Allow the Android callback URL

1. Open [TrueApp Business → Auth → URL Configuration](https://supabase.com/dashboard/project/hvyvmyzrbhlbnhvpnpgp/auth/url-configuration).
2. In **Additional Redirect URLs**, add:

   `trueappbusiness://auth/callback`

3. Save the URL configuration.

## 4. App-side callback

Android registers `trueappbusiness://auth/callback` as an app deep link. The app opens Google sign-in externally, receives the Supabase Auth callback, validates the returned Supabase access token, and stores the Supabase session locally.

The Google Client Secret belongs only in Supabase Auth provider settings. It must never be embedded in the APK.
