import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";

// Resolve canonical site URL with priority: explicit SITE_URL -> Vercel production/preview URL -> fallback.
function resolveSiteUrl() {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) {
    return /^https?:\/\//i.test(explicit) ? explicit : `https://${explicit}`;
  }
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "https://floor-by-request.vercel.app";
}

export default defineConfig({
  output: "static",
  site: resolveSiteUrl(),
  integrations: [preact()],
  build: {
    assets: "_astro",
  },
});
