"use strict";
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const supabaseUrl = String(process.env.SUPABASE_URL || "").trim();
const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "").trim();
const anonKey = String(process.env.SUPABASE_ANON_KEY || "").trim();
const siteUrl = String(process.env.PUBLIC_SITE_URL || "https://teymorium.github.io/Logos/").trim();

if (/service[_-]?role|sb_secret_/i.test(publishableKey) || /service[_-]?role|sb_secret_/i.test(anonKey)) {
  throw new Error("A secret Supabase key was supplied to the public frontend build. Use only a publishable/anon key.");
}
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
