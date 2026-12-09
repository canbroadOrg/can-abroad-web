import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env";
import {
  checkMysqlConnection,
  createMysqlPool,
  getSafeDatabaseTarget,
} from "../src/lib/db-pool.mjs";

const { loadEnvConfig } = nextEnv;

const MIGRATIONS_DIR = path.resolve(process.cwd(), "database", "migrations");
const LOCK_NAME = "canbroad_schema_migration_lock";
const FORBIDDEN_PATTERNS = [
  { label: "DROP DATABASE", regex: /\bDROP\s+DATABASE\b/i },
  { label: "DROP SCHEMA", regex: /\bDROP\s+SCHEMA\b/i },
  { label: "DROP TABLE", regex: /\bDROP\s+TABLE\b/i },
  { label: "TRUNCATE", regex: /\bTRUNCATE\b/i },
];

function computeChecksum(content) {
  const normalized = content.replace(/\r\n/g, "\n");
  return crypto.createHash("sha256").update(normalized, "utf8").digest("hex");
}

function splitSqlStatements(sql) {
  const statements = [];
  let current = "";
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1] ?? "";

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        current += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && !inBacktick) {
      if (ch === "-" && next === "-") {
        inLineComment = true;
        i += 1;
        continue;
      }
      if (ch === "/" && next === "*") {
        inBlockComment = true;
        i += 1;
        continue;
      }
    }

    if (ch === "'" && !inDoubleQuote && !inBacktick) {
      if (inSingleQuote && next === "'") {
        current += "''";
        i += 1;
        continue;
      }
      if (sql[i - 1] !== "\\") {
        inSingleQuote = !inSingleQuote;
      }
    } else if (ch === '"' && !inSingleQuote && !inBacktick) {
      if (sql[i - 1] !== "\\") {
        inDoubleQuote = !inDoubleQuote;
      }
    } else if (ch === "`" && !inSingleQuote && !inDoubleQuote) {
      inBacktick = !inBacktick;
    }

    if (ch === ";" && !inSingleQuote && !inDoubleQuote && !inBacktick) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = "";
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail.length > 0) {
    statements.push(tail);
  }
  return statements;
}

async function listMigrationFiles() {
  const entries = await fs.readdir(MIGRATIONS_DIR, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && /^\d+_[a-z0-9_]+\.sql$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const migrations = [];
  for (const filename of files) {
    const filePath = path.join(MIGRATIONS_DIR, filename);
    const content = await fs.readFile(filePath, "utf8");
    const version = filename.replace(/\.sql$/i, "");

    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        throw new Error(
          `Migration "${filename}" contains forbidden destructive statement "${rule.label}". Aborting for safety.`,
        );
      }
    }

    const statements = splitSqlStatements(content);
    migrations.push({
      version,
      filename,
      filePath,
      checksum: computeChecksum(content),
      statements,
    });
  }

  return migrations;
}

async function ensureSchemaMigrationsTable(conn) {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`schema_migrations\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`version\` VARCHAR(64) NOT NULL,
      \`filename\` VARCHAR(255) NOT NULL,
      \`checksum\` CHAR(64) NOT NULL,
      \`applied_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`execution_time_ms\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`status\` VARCHAR(32) NOT NULL DEFAULT 'applied',
      \`notes\` VARCHAR(500) NULL,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_schema_migrations_version\` (\`version\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

async function readAppliedMigrations(conn) {
  const [tableRows] = await conn.query("SHOW TABLES LIKE 'schema_migrations'");
  if (!Array.isArray(tableRows) || tableRows.length === 0) {
    return new Map();
  }
  const [rows] = await conn.query(
    "SELECT version, filename, checksum, applied_at, execution_time_ms, status, notes FROM schema_migrations ORDER BY id ASC",
  );
  const map = new Map();
  for (const row of rows) {
    map.set(String(row.version), row);
  }
  return map;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const statusOnly = args.has("--status");

  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  const target = getSafeDatabaseTarget(process.env);
  const pool = createMysqlPool(process.env);

  try {
    const health = await checkMysqlConnection(pool);
    if (!health.ok) {
      throw new Error("Database health check did not return ok=true.");
    }
    if (health.databaseName !== target.database) {
      throw new Error(
        `Database mismatch: expected "${target.database}", connected to "${health.databaseName}".`,
      );
    }

    console.log("Database Preflight Verified:");
    console.log(`  Host:           ${target.host}:${target.port}`);
    console.log(`  Database:       ${health.databaseName}`);
    console.log(`  Engine Version: ${health.serverVersion}`);
    console.log(`  Current User:   ${health.currentUser}`);
    console.log(`  Existing Tables:${health.tableCount}`);

    const migrations = await listMigrationFiles();
    if (migrations.length === 0) {
      console.log("\nNo migration SQL files found.");
      return;
    }

    const conn = await pool.getConnection();
    try {
      const applied = await readAppliedMigrations(conn);

      // Verify historical integrity before doing anything
      const pending = [];
      for (const mig of migrations) {
        const record = applied.get(mig.version);
        if (!record) {
          pending.push(mig);
          continue;
        }
        if (record.status === "failed") {
          throw new Error(
            `Historical migration "${mig.version}" is marked as "failed". Inspect the database state manually before continuing; never blindly rerun partial DDL.`,
          );
        }
        if (record.checksum !== mig.checksum) {
          throw new Error(
            `Checksum mismatch on previously applied migration "${mig.filename}" (expected ${record.checksum}, found ${record.checksum !== mig.checksum ? mig.checksum : ""}). Historical migration files must never be modified after application.`,
          );
        }
      }

      console.log("\nMigration Status:");
      for (const mig of migrations) {
        const rec = applied.get(mig.version);
        if (rec) {
          console.log(
            `  [APPLIED] ${mig.filename} (${rec.checksum.slice(0, 12)}..., ${rec.execution_time_ms} ms)`,
          );
        } else {
          console.log(
            `  [PENDING] ${mig.filename} (${mig.statements.length} SQL statements, ${mig.checksum.slice(0, 12)}...)`,
          );
        }
      }

      if (statusOnly) {
        console.log(`\nSummary: ${migrations.length - pending.length} applied, ${pending.length} pending.`);
        return;
      }

      if (pending.length === 0) {
        console.log("\nAll migrations are already up to date. Nothing to execute.");
        return;
      }

      // Acquire advisory lock to prevent concurrent migration runs
      const [lockRows] = await conn.query("SELECT GET_LOCK(?, 10) AS acquired", [LOCK_NAME]);
      const acquired = Array.isArray(lockRows) && lockRows[0] && Number(lockRows[0].acquired) === 1;
      if (!acquired) {
        throw new Error(`Could not acquire migration lock "${LOCK_NAME}". Another migration may be running.`);
      }

      try {
        await ensureSchemaMigrationsTable(conn);

        for (const mig of pending) {
          console.log(`\nApplying pending migration: ${mig.filename} (${mig.statements.length} statements)...`);
          const startedAt = performance.now();
          let executedCount = 0;

          try {
            for (const stmt of mig.statements) {
              await conn.query(stmt);
              executedCount += 1;
            }
            const elapsedMs = Math.round(performance.now() - startedAt);
            await conn.execute(
              `INSERT INTO schema_migrations (version, filename, checksum, execution_time_ms, status, notes)
               VALUES (?, ?, ?, ?, 'applied', ?)`,
              [
                mig.version,
                mig.filename,
                mig.checksum,
                elapsedMs,
                `Executed ${executedCount} statements (DDL statements commit implicitly in MySQL/MariaDB).`,
              ],
            );
            console.log(`  -> Applied ${mig.filename} cleanly in ${elapsedMs} ms (${executedCount} statements).`);
          } catch (err) {
            const elapsedMs = Math.round(performance.now() - startedAt);
            const reason = err instanceof Error ? err.message : String(err);
            // Record failure state if schema_migrations exists so partial DDL is flagged for inspection
            try {
              await conn.execute(
                `INSERT INTO schema_migrations (version, filename, checksum, execution_time_ms, status, notes)
                 VALUES (?, ?, ?, ?, 'failed', ?)
                 ON DUPLICATE KEY UPDATE status = 'failed', notes = VALUES(notes), execution_time_ms = VALUES(execution_time_ms)`,
                [
                  mig.version,
                  mig.filename,
                  mig.checksum,
                  elapsedMs,
                  `Failed at statement ${executedCount + 1}/${mig.statements.length}: ${reason}`.slice(0, 490),
                ],
              );
            } catch {
              // Ignore secondary tracking write errors
            }
            throw new Error(
              `Migration "${mig.filename}" failed at statement ${executedCount + 1}/${mig.statements.length}: ${reason}`,
            );
          }
        }
      } finally {
        await conn.query("SELECT RELEASE_LOCK(?)", [LOCK_NAME]);
      }

      const postCheck = await checkMysqlConnection(pool);
      console.log(`\nMigration Complete. Database now has ${postCheck.tableCount} tables.`);
    } finally {
      conn.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nMigration Runner FAILED: ${message}`);
  process.exitCode = 1;
});
