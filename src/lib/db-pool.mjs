import mysql from "mysql2/promise";

const REQUIRED_ENV_KEYS = ["DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME"];

function parseInteger(value, name, min, max, fallback) {
  if (value === undefined || value === "") {
    return fallback;
  }
  if (!/^\d+$/.test(String(value).trim())) {
    throw new Error(`Invalid numeric database configuration for ${name}.`);
  }
  const parsed = Number.parseInt(String(value).trim(), 10);
  if (parsed < min || parsed > max) {
    throw new Error(`Database configuration ${name} must be between ${min} and ${max}.`);
  }
  return parsed;
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function isLoopbackHost(host) {
  return LOOPBACK_HOSTS.has(String(host).trim().toLowerCase());
}

function resolveSslOption(rawSsl) {
  if (!rawSsl) return undefined;
  const normalized = String(rawSsl).trim().toLowerCase();
  if (normalized === "" || normalized === "false" || normalized === "0" || normalized === "disable") {
    return undefined;
  }
  if (normalized === "true" || normalized === "1" || normalized === "require" || normalized === "strict") {
    return { rejectUnauthorized: true };
  }
  if (normalized === "relaxed" || normalized === "skip-verify") {
    return { rejectUnauthorized: false };
  }
  throw new Error(`Unsupported DB_SSL mode "${rawSsl}". Use "false", "true", or "relaxed".`);
}

/**
 * Validates and builds safe mysql2 PoolOptions strictly from environment variables.
 * Never logs or exposes credential values in thrown errors.
 */
export function buildMysqlPoolOptions(env = process.env) {
  const missing = REQUIRED_ENV_KEYS.filter((key) => {
    const val = env[key];
    return val === undefined || String(val).trim() === "";
  });

  if (missing.length > 0) {
    throw new Error(`Missing required database environment variables: ${missing.join(", ")}`);
  }

  const host = String(env.DB_HOST).trim();
  const user = String(env.DB_USER).trim();
  const database = String(env.DB_NAME).trim();
  const password = String(env.DB_PASSWORD);
  const port = parseInteger(env.DB_PORT, "DB_PORT", 1, 65535, 3306);
  const connectionLimit = parseInteger(env.DB_CONNECTION_LIMIT, "DB_CONNECTION_LIMIT", 1, 50, 10);
  const ssl = resolveSslOption(env.DB_SSL);
  const explicitKeyRetrieval = String(env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL ?? "").trim().toLowerCase() === "true";
  // MySQL 8 caching_sha2_password requires TLS or RSA key retrieval; only allow automatic key retrieval on loopback.
  const allowPublicKeyRetrieval = !ssl && (isLoopbackHost(host) || explicitKeyRetrieval);

  if (user.toLowerCase() === "root") {
    throw new Error("DB_USER must be a dedicated non-root database user.");
  }

  return {
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit,
    maxIdle: connectionLimit,
    idleTimeout: 60000,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    charset: "utf8mb4",
    ...(ssl ? { ssl } : {}),
    ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
  };
}

/**
 * Returns non-sensitive connection metadata (never includes password) for diagnostics.
 */
export function getSafeDatabaseTarget(env = process.env) {
  const opts = buildMysqlPoolOptions(env);
  return {
    host: opts.host,
    port: opts.port,
    user: opts.user,
    database: opts.database,
    connectionLimit: opts.connectionLimit,
    sslEnabled: Boolean(opts.ssl),
  };
}

/**
 * Creates a configured mysql2/promise connection pool from environment variables.
 */
export function createMysqlPool(env = process.env) {
  const options = buildMysqlPoolOptions(env);
  return mysql.createPool(options);
}

/**
 * Performs a strictly read-only connection and metadata check using a pooled connection.
 * Does not create tables or modify any database state.
 */
export async function checkMysqlConnection(pool) {
  const startedAt = performance.now();
  const conn = await pool.getConnection();

  try {
    await conn.ping();

    const [metaRows] = await conn.query(
      `SELECT
        DATABASE() AS databaseName,
        VERSION() AS serverVersion,
        CURRENT_USER() AS currentUser,
        @@character_set_database AS databaseCharset,
        @@collation_database AS databaseCollation,
        1 AS ok`,
    );

    const [tableRows] = await conn.query("SHOW TABLES");
    const meta = Array.isArray(metaRows) && metaRows.length > 0 ? metaRows[0] : {};
    const latencyMs = Math.round((performance.now() - startedAt) * 100) / 100;

    return {
      ok: Boolean(meta.ok === 1),
      databaseName: String(meta.databaseName ?? ""),
      serverVersion: String(meta.serverVersion ?? ""),
      currentUser: String(meta.currentUser ?? ""),
      databaseCharset: String(meta.databaseCharset ?? ""),
      databaseCollation: String(meta.databaseCollation ?? ""),
      tableCount: Array.isArray(tableRows) ? tableRows.length : 0,
      latencyMs,
    };
  } finally {
    conn.release();
  }
}
