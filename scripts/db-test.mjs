import nextEnv from "@next/env";
import {
  checkMysqlConnection,
  createMysqlPool,
  getSafeDatabaseTarget,
} from "../src/lib/db-pool.mjs";

const { loadEnvConfig } = nextEnv;

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  const target = getSafeDatabaseTarget(process.env);
  console.log("MySQL Connection Target (from environment):");
  console.log(`  Host:             ${target.host}:${target.port}`);
  console.log(`  Database:         ${target.database}`);
  console.log(`  User:             ${target.user}`);
  console.log(`  Connection Limit: ${target.connectionLimit}`);
  console.log(`  SSL Enabled:      ${target.sslEnabled}`);

  const pool = createMysqlPool(process.env);

  try {
    const health = await checkMysqlConnection(pool);

    // Also verify concurrent pooled query reuse cleanly without touching schema/data.
    const [[rowA], [rowB]] = await Promise.all([
      pool.query("SELECT 1 + 1 AS sum"),
      pool.query("SELECT 2 + 2 AS sum"),
    ]);

    const sumA = Array.isArray(rowA) && rowA[0] ? rowA[0].sum : null;
    const sumB = Array.isArray(rowB) && rowB[0] ? rowB[0].sum : null;

    if (!health.ok || sumA !== 2 || sumB !== 4) {
      throw new Error("Connection check or pooled query verification returned unexpected values.");
    }

    console.log("\nMySQL Connection Test PASSED:");
    console.log(`  Connected DB:     ${health.databaseName}`);
    console.log(`  Server Version:   ${health.serverVersion}`);
    console.log(`  Current User:     ${health.currentUser}`);
    console.log(`  Charset/Collate:  ${health.databaseCharset} / ${health.databaseCollation}`);
    console.log(`  Existing Tables:  ${health.tableCount}`);
    console.log(`  Round-Trip Time:  ${health.latencyMs} ms`);
    console.log("  Pooled Reuse:     OK (concurrent SELECT checks passed)");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nMySQL Connection Test FAILED: ${message}`);
  process.exitCode = 1;
});
