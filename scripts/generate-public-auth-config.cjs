"use strict";
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
// Public client configuration only. Publishable keys are designed for browser use;
// authorization is enforced by database grants and Row Level Security.
const DEFAULT_SUPABASE_URL = "https://bsicgozlgxwdzzvyriol.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_dy9i5RxNMnRtEPLwry-Cgg_SfPqdFXY";
const supabaseUrl = String(process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || DEFAULT_PUBLISHABLE_KEY).trim();
const anonKey = String(process.env.SUPABASE_ANON_KEY || "").trim();
const siteUrl = String(process.env.PUBLIC_SITE_URL || "https://teymorium.github.io/Logos/").trim();

function assertPublicKey(name, key) {
  if (!key) return;
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return;
  const parts = key.split(".");
  if (parts.length === 3) {
    let payload;
    try {
      payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch (_) {
      throw new Error(name + " is not a valid public Supabase key.");
    }
    if (payload && payload.role === "anon") return;
    throw new Error(name + " is not an anon/public key. Refusing to expose a private Supabase key.");
  }
  throw new Error(name + " must be a Supabase publishable key or legacy anon JWT.");
}
assertPublicKey("SUPABASE_PUBLISHABLE_KEY", publishableKey);
assertPublicKey("SUPABASE_ANON_KEY", anonKey);
if (supabaseUrl) {
  const parsed = new URL(supabaseUrl);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error("SUPABASE_URL must be an HTTPS URL without embedded credentials.");
  }
}
const parsedSite = new URL(siteUrl);
if (parsedSite.protocol !== "https:" || parsedSite.username || parsedSite.password) {
  throw new Error("PUBLIC_SITE_URL must be an HTTPS URL without embedded credentials.");
}
const configured = Boolean(supabaseUrl && publishableKey);
const payload = {
  url: supabaseUrl,
  publishableKey,
  anonKey,
  siteUrl: parsedSite.href.endsWith("/") ? parsedSite.href : parsedSite.href + "/"
};
const output = "/* Generated in CI from public repository variables. Never add private keys here. */\n" +
  "window.LOGOSTIK_SUPABASE_CONFIG = Object.freeze(" + JSON.stringify(payload, null, 2) + ");\n";
fs.writeFileSync(path.join(root, "auth", "config.runtime.js"), output, "utf8");
console.log(configured
  ? "Public Supabase configuration generated (URL + publishable key; values not logged)."
  : "Supabase variables are not configured. Static site will deploy with authentication disabled and a setup notice.");
