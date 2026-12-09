import "server-only";

import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import {
  checkMysqlConnection,
  createMysqlPool,
  type DatabaseConnectionCheck,
} from "./db-pool.mjs";

export type { DatabaseConnectionCheck };
export type SqlParams = Parameters<Pool["execute"]>[1];

const globalForMysql = globalThis as typeof globalThis & {
  __canbroadMysqlPool?: Pool;
};

/**
 * Returns the shared application MySQL connection pool.
 * Reuses a global singleton in development to avoid exhausting connections across HMR reloads.
 */
export function getPool(): Pool {
  if (!globalForMysql.__canbroadMysqlPool) {
    globalForMysql.__canbroadMysqlPool = createMysqlPool(process.env);
  }
  return globalForMysql.__canbroadMysqlPool;
}

/**
 * Executes a parameterized SELECT/read query against the shared connection pool.
 */
export async function query<T extends RowDataPacket[]>(
  sql: string,
  params?: SqlParams,
): Promise<T> {
  const [rows] = await getPool().execute<T>(sql, params);
  return rows;
}

/**
 * Executes a parameterized INSERT/UPDATE/DELETE statement and returns result metadata.
 */
export async function execute(
  sql: string,
  params?: SqlParams,
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params);
  return result;
}

/**
 * Runs work inside a MySQL transaction, rolling back automatically on error.
 */
export async function withTransaction<T>(
  callback: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

/**
 * Verifies live database connectivity and server metadata using the shared pool.
 */
export async function testDatabaseConnection(): Promise<DatabaseConnectionCheck> {
  return checkMysqlConnection(getPool());
}

/**
 * Closes the shared connection pool cleanly (for graceful shutdown or scripts).
 */
export async function closePool(): Promise<void> {
  if (globalForMysql.__canbroadMysqlPool) {
    const pool = globalForMysql.__canbroadMysqlPool;
    globalForMysql.__canbroadMysqlPool = undefined;
    await pool.end();
  }
}
