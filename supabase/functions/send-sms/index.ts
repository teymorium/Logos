import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const GHASEDAK_ENDPOINT =
  "https://gateway.ghasedak.me/rest/api/v1/WebService/SendOtpWithParams";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function toGhasedakMobile(phone: string): string {
  const value = phone.replace(/[\\s()-]/g, "");
  let local = value;

  if (value.startsWith("+989")) local = "0" + value.slice(3);
  else if (value.startsWith("00989")) local = "0" + value.slice(4);
  else if (value.startsWith("989")) local = "0" + value.slice(2);

  if (!/^09\\d{9}$/.test(local)) {
    throw new Error("unsupported_phone_format");
  }
  return local;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const hookSecret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  const apiKey = Deno.env.get("GHASEDAK_API_KEY");
  const templateName = Deno.env.get("GHASEDAK_OTP_TEMPLATE");

  if (!hookSecret || !apiKey || !templateName) {
    console.error("SMS hook configuration is incomplete.");
    return json({ error: "sms_provider_not_configured" }, 500);
  }

  const rawBody = await req.text();
  try {
    const secret = hookSecret.replace(/^v1,whsec_/, "");
    const webhook = new Webhook(secret);
    const event = webhook.verify(rawBody, Object.fromEntries(req.headers)) as {
      user?: { phone?: string };
      sms?: { otp?: string };
    };

    const phone = String(event.user?.phone || "");
    const otp = String(event.sms?.otp || "");
    if (!/^\\d{4,8}$/.test(otp)) {
      console.error("SMS hook received an invalid OTP payload.");
      return json({ error: "invalid_sms_payload" }, 400);
    }

    const mobile = toGhasedakMobile(phone);
    const response = await fetch(GHASEDAK_ENDPOINT, {
      method: "POST",
      headers: {
        "ApiKey": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        receptors: [{ mobile, clientReferenceId: crypto.randomUUID() }],
        templateName,
        param1: otp,
        isVoice: false,
        udh: false,
      }),
      signal: AbortSignal.timeout(12000),
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || result?.IsSuccess !== true) {
      console.error("Ghasedak rejected an authentication SMS.", {
        httpStatus: response.status,
        providerStatus: result?.StatusCode ?? null,
      });
      return json({ error: "sms_delivery_failed" }, 502);
    }

    return json({});
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown_error";
    console.error("SMS hook failed.", { reason });
    return json({ error: "sms_hook_failed" }, 500);
  }
});
