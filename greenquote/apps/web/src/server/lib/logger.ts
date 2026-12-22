/**
 * Minimal structured logger with a pino-compatible call signature
 * (`logger.info({ ...context }, "message")`).
 *
 * Writes single-line JSON to stdout/stderr, which both Vercel and Render capture as-is.
 * Kept dependency-free so the web app does not rely on packages hoisted from other workspaces.
 */

type Level = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minLevel(): number {
  if (process.env.NODE_ENV === "test") return Number.POSITIVE_INFINITY;
  return process.env.NODE_ENV === "production" ? LEVEL_ORDER.info : LEVEL_ORDER.debug;
}

function serialize(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  return value;
}

function write(level: Level, contextOrMessage: unknown, message?: string) {
  if (LEVEL_ORDER[level] < minLevel()) return;

  const context =
    typeof contextOrMessage === "string" || contextOrMessage === undefined
      ? {}
      : Object.fromEntries(
          Object.entries(contextOrMessage as Record<string, unknown>).map(([key, val]) => [key, serialize(val)])
        );
  const msg = typeof contextOrMessage === "string" ? contextOrMessage : message ?? "";

  const line = JSON.stringify({ level, time: new Date().toISOString(), name: "greenquote", msg, ...context });
  if (level === "error" || level === "warn") {
    console.error(line);
  } else {
    console.log(line);
  }

  if (level === "error" && process.env.ERROR_WEBHOOK_URL) {
    void fetch(process.env.ERROR_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: line,
    }).catch(() => undefined);
  }
}

export const logger = {
  debug: (contextOrMessage: unknown, message?: string) => write("debug", contextOrMessage, message),
  info: (contextOrMessage: unknown, message?: string) => write("info", contextOrMessage, message),
  warn: (contextOrMessage: unknown, message?: string) => write("warn", contextOrMessage, message),
  error: (contextOrMessage: unknown, message?: string) => write("error", contextOrMessage, message),
};
