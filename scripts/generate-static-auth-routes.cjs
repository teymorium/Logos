"use strict";
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const templatePath = path.join(root, "auth", "route-template.html");
const html = fs.readFileSync(templatePath, "utf8");
const routes = [
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "verify-email",
  "onboarding",
  "account",
  "account/profile",
  "account/security",
  "account/roles",
  "account/settings",
  "auth/callback"
];

for (const route of routes) {
  const segments = route.split("/");
  if (!segments.every(segment => /^[a-z-]+$/.test(segment))) {
    throw new Error("Unsafe static route path in auth route catalogue.");
  }
  const directory = path.join(root, ...segments);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "index.html"), html, "utf8");
}
console.log("Generated " + routes.length + " static LOGOStik account routes.");
