import "server-only";

type LogLevel = "info" | "warn" | "error";
type LogData = Record<string, unknown>;

const REDACTED_KEYS = new Set([
  "password",
  "passwordHash",
  "token",
  "tokenHash",
  "secret",
  "authorization",
  "cookie",
  "apiKey",
  "stripeSecret",
]);

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 3) {
    return "[depth-limit]";
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item, depth + 1));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        REDACTED_KEYS.has(key) ? "[redacted]" : sanitize(item, depth + 1),
      ]),
    );
  }

  return value;
}

function write(level: LogLevel, event: string, data?: LogData) {
  const payload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(data ? (sanitize(data) as LogData) : {}),
  };

  console[level](JSON.stringify(payload));
}

export const logger = {
  info: (event: string, data?: LogData) => write("info", event, data),
  warn: (event: string, data?: LogData) => write("warn", event, data),
  error: (event: string, data?: LogData) => write("error", event, data),
};
