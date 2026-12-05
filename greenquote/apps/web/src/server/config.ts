/**
 * Central runtime configuration for the GreenQuote Next.js server.
 *
 * The same build runs on Vercel (serverless functions) and on Render (long-lived
 * `next start` process). Everything is read lazily from `process.env` so that:
 *   - `next build` never needs production secrets (nothing here is evaluated at import time
 *     except plain flags), and
 *   - a missing secret in production fails loudly on first use instead of silently falling
 *     back to a publicly known development value (which would let anyone forge JWTs).
 */

export class ConfigError extends Error {
  constructor(public readonly variable: string) {
    super(
      `Server configuration error: the ${variable} environment variable is not set. ` +
        `Add it in your hosting dashboard (Vercel → Project → Settings → Environment Variables, ` +
        `or Render → Service → Environment) and redeploy.`
    );
    this.name = "ConfigError";
  }
}

const DEV_DEFAULTS = {
  mongoUri: "mongodb://127.0.0.1:27017/greenquote",
  jwtSecret: "greenquote_dev_secret_key_32_characters_minimum!!",
  jwtRefreshSecret: "greenquote_dev_refresh_secret_32_chars_min!!",
  piiEncryptionKey: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
} as const;

function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

function required(names: string[], devDefault: string): string {
  for (const name of names) {
    const value = env(name);
    if (value) return value;
  }
  if (isProductionRuntime()) {
    throw new ConfigError(names[0]!);
  }
  return devDefault;
}

function flag(name: string, defaultValue: boolean): boolean {
  const value = env(name);
  if (value === undefined) return defaultValue;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

export const config = {
  get nodeEnv(): string {
    return process.env.NODE_ENV || "development";
  },
  get isProduction(): boolean {
    return isProductionRuntime();
  },
  get mongoUri(): string {
    return required(["MONGODB_URI", "MONGO_URI"], DEV_DEFAULTS.mongoUri);
  },
  get jwtSecret(): string {
    return required(["JWT_SECRET"], DEV_DEFAULTS.jwtSecret);
  },
  get jwtRefreshSecret(): string {
    return required(["JWT_REFRESH_SECRET"], DEV_DEFAULTS.jwtRefreshSecret);
  },
  jwtExpiresIn: "15m" as const,
  accessTokenMaxAgeSec: 15 * 60,
  refreshTokenMaxAgeSec: 7 * 24 * 60 * 60,
  get piiEncryptionKey(): string {
    return required(["PII_ENCRYPTION_KEY"], DEV_DEFAULTS.piiEncryptionKey);
  },
  /** Optional shared secret that unlocks POST /v1/system/seed in production. Empty = disabled. */
  get adminSeedSecret(): string {
    return env("ADMIN_SEED_SECRET") ?? "";
  },
  /**
   * Demo mode (default ON): there is no SMS / e-mail provider wired up yet, so OTP codes are
   * returned in API responses and shown in the UI, and an empty database is auto-seeded with
   * the demo accounts and the `demo-token` quote. Set DEMO_MODE=false once a real OTP delivery
   * provider is integrated.
   */
  get demoMode(): boolean {
    return flag("DEMO_MODE", true);
  },
};

/** Non-secret view of the configuration, safe to expose from /health for deployment debugging. */
export function configDiagnostics() {
  const has = (...names: string[]) => names.some((name) => Boolean(env(name)));
  return {
    nodeEnv: config.nodeEnv,
    demoMode: config.demoMode,
    platform: env("VERCEL") ? "vercel" : env("RENDER") ? "render" : "self-hosted",
    env: {
      MONGODB_URI: has("MONGODB_URI", "MONGO_URI"),
      JWT_SECRET: has("JWT_SECRET"),
      JWT_REFRESH_SECRET: has("JWT_REFRESH_SECRET"),
      PII_ENCRYPTION_KEY: has("PII_ENCRYPTION_KEY"),
      ADMIN_SEED_SECRET: has("ADMIN_SEED_SECRET"),
      BACKEND_URL: has("BACKEND_URL"),
    },
  };
}
