# LOGOStik — Ghasedak SMS Hook

This function is the private Supabase Auth **Send SMS Hook** adapter for Iranian mobile numbers. Supabase generates and verifies the OTP; this function only delivers it through Ghasedak.

## Required Supabase Edge Function secrets

Set these in **Supabase Dashboard → Edge Functions → Secrets**. Never commit them to GitHub or expose them in browser code.

- `SEND_SMS_HOOK_SECRET`: the signing secret generated when configuring the Supabase Auth Send SMS Hook (format starts with `v1,whsec_`).
- `GHASEDAK_API_KEY`: API key from the Ghasedak account.
- `GHASEDAK_OTP_TEMPLATE`: exact approved Ghasedak OTP template name. The template must include the first parameter for the code (Ghasedak `param1`).

## Deploy and connect

1. Deploy this function as `send-sms` with JWT verification disabled. Supabase Auth authenticates hook requests using Standard Webhooks signatures, not a user JWT.
2. In **Authentication → Hooks**, add an HTTP **Send SMS** hook and select the deployed `send-sms` function URL.
3. Generate/copy the hook signing secret into Edge Function secrets as `SEND_SMS_HOOK_SECRET`.
4. Enable Phone under **Authentication → Providers**. Keep automatic phone confirmation disabled so Supabase requires OTP verification.
5. Configure rate limits and CAPTCHA before opening registration to the public.

## Provider behavior

- Uses Ghasedak `SendOtpWithParams` and sends the Supabase-generated OTP as `param1`.
- Accepts Iranian mobile numbers in E.164 (+989...) or local (09...) format.
- Returns success only when Ghasedak returns HTTP success and `IsSuccess: true`.
- Does not log phone numbers, OTP values, API keys, or the provider's message body.

## Important

Create and approve an OTP template in Ghasedak first. The approved template must mention LOGOStik and contain a first parameter for the OTP. Do not send real OTPs until the credentials, template, hook signature, and delivery have been tested with a number you control.
