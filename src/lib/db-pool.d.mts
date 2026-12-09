import type { Pool, PoolOptions } from "mysql2/promise";

export interface SafeDatabaseTarget {
  host: string;
  port: number;
  user: string;
  database: string;
  connectionLimit: number;
  sslEnabled: boolean;
}

export interface DatabaseConnectionCheck {
  ok: boolean;
  databaseName: string;
  serverVersion: string;
  currentUser: string;
  databaseCharset: string;
  databaseCollation: string;
  tableCount: number;
  latencyMs: number;
}

export function buildMysqlPoolOptions(env?: NodeJS.ProcessEnv): PoolOptions;
export function getSafeDatabaseTarget(env?: NodeJS.ProcessEnv): SafeDatabaseTarget;
export function createMysqlPool(env?: NodeJS.ProcessEnv): Pool;
export function checkMysqlConnection(pool: Pool): Promise<DatabaseConnectionCheck>;
