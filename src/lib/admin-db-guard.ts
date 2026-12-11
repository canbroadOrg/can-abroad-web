import "server-only";

function isNextControlFlowError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const digest = (err as { digest?: unknown }).digest;
  if (typeof digest === "string") {
    if (
      digest.startsWith("NEXT_") ||
      digest === "HANGING_PROMISE_REJECTION" ||
      digest === "DYNAMIC_SERVER_USAGE"
    ) {
      return true;
    }
  }
  const message = err instanceof Error ? err.message : "";
  return message.includes("During prerendering");
}

const DB_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "EHOSTUNREACH",
  "ECONNRESET",
  "EPIPE",
  "PROTOCOL_CONNECTION_LOST",
  "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
  "ER_ACCESS_DENIED_ERROR",
  "ER_DBACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
  "ER_CON_COUNT_ERROR",
  "ER_TOO_MANY_USER_CONNECTIONS",
]);

export function isDatabaseConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string" && DB_ERROR_CODES.has(code)) {
    return true;
  }
  const message = err instanceof Error ? err.message : "";
  return (
    message.includes("Database") ||
    message.includes("ECONNREFUSED") ||
    message.includes("ETIMEDOUT") ||
    message.includes("ENOTFOUND") ||
    message.includes("connect") ||
    message.includes("Missing required MySQL")
  );
}

/**
 * Wraps server-side admin data loading so database failures return `{ ok: false }`
 * instead of crashing the admin UI, while preserving Next.js redirect/notFound control flow.
 */
export async function loadAdminData<T>(
  loader: () => Promise<T>,
  context: string,
): Promise<{ ok: true; data: T } | { ok: false }> {
  try {
    const data = await loader();
    return { ok: true, data };
  } catch (err) {
    if (isNextControlFlowError(err)) {
      throw err;
    }
    console.error(`[admin/${context}] Database load failed:`, err instanceof Error ? err.message : String(err));
    return { ok: false };
  }
}
