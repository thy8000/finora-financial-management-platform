export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const [{ env }, { logger }] = await Promise.all([
    import("@/config/env"),
    import("@/lib/logger"),
  ]);

  logger.info("app.start", {
    environment: env.NODE_ENV,
    appUrl: env.NEXT_PUBLIC_APP_URL,
  });
}
