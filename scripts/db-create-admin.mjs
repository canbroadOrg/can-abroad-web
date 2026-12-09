import readline from "node:readline";
import nextEnv from "@next/env";
import {
  checkMysqlConnection,
  createMysqlPool,
  getSafeDatabaseTarget,
} from "../src/lib/db-pool.mjs";
import { generatePasswordSalt, hashPassword } from "../src/lib/auth-crypto.mjs";

const { loadEnvConfig } = nextEnv;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_ROLES = new Set(["super_admin", "admin", "editor"]);

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const [key, inlineVal] = arg.slice(2).split("=", 2);
      if (inlineVal !== undefined) {
        result[key] = inlineVal;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        result[key] = argv[i + 1];
        i += 1;
      } else {
        result[key] = "true";
      }
    }
  }
  return result;
}

function promptLine(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptPassword(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    if (!stdin.isTTY) {
      const rl = readline.createInterface({ input: stdin, output: stdout });
      rl.question("", (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    let value = "";
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const onData = (char) => {
      if (char === "\r" || char === "\n" || char === "\u0004") {
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(value);
        return;
      }
      if (char === "\u0003") {
        stdin.setRawMode(Boolean(wasRaw));
        stdout.write("\nCancelled.\n");
        process.exit(1);
      }
      if (char === "\u007f" || char === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          stdout.write("\b \b");
        }
        return;
      }
      value += char;
      stdout.write("*");
    };

    stdin.on("data", onData);
  });
}

function validatePasswordStrength(password) {
  if (!password || password.length < 12) {
    return "Password must be at least 12 characters long.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must include uppercase, lowercase, and numeric characters.";
  }
  return null;
}

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  const args = parseArgs(process.argv.slice(2));
  const target = getSafeDatabaseTarget(process.env);
  const pool = createMysqlPool(process.env);

  try {
    const health = await checkMysqlConnection(pool);
    if (!health.ok || health.databaseName !== target.database) {
      throw new Error("Target database connection verification failed.");
    }

    const emailRaw =
      args.email ||
      process.env.CANBROAD_ADMIN_EMAIL ||
      (await promptLine("Admin email: "));
    const email = String(emailRaw).trim().toLowerCase();

    if (!EMAIL_RE.test(email) || email.length > 191) {
      throw new Error("Please provide a valid administrator email address.");
    }

    const fullName =
      args.name ||
      process.env.CANBROAD_ADMIN_NAME ||
      (await promptLine("Full name: "));
    if (!fullName || fullName.trim().length < 2) {
      throw new Error("Full name must be at least 2 characters.");
    }

    const roleInput =
      (args.role || process.env.CANBROAD_ADMIN_ROLE || "super_admin").trim().toLowerCase();
    const role = VALID_ROLES.has(roleInput) ? roleInput : "admin";

    let password = args.password || process.env.CANBROAD_ADMIN_PASSWORD || "";
    if (!password) {
      password = await promptPassword("Password (min 12 chars, upper+lower+digit): ");
      const confirm = await promptPassword("Confirm password: ");
      if (password !== confirm) {
        throw new Error("Passwords do not match.");
      }
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      throw new Error(strengthError);
    }

    const salt = generatePasswordSalt();
    const passwordHash = hashPassword(password, salt);

    const [existing] = await pool.execute(
      "SELECT id, email FROM admin_users WHERE email = ? LIMIT 1",
      [email],
    );

    if (Array.isArray(existing) && existing.length > 0) {
      const updateMode = args["update-password"] === "true";
      if (!updateMode) {
        throw new Error(
          `Administrator "${email}" already exists. Pass --update-password to reset their credentials safely.`,
        );
      }
      await pool.execute(
        `UPDATE admin_users
         SET full_name = ?, role = ?, password_hash = ?, password_salt = ?, is_active = 1
         WHERE id = ?`,
        [fullName.trim(), role, passwordHash, salt, existing[0].id],
      );
      console.log(`\nUpdated credentials for existing administrator "${email}" (ID ${existing[0].id}).`);
      return;
    }

    const [result] = await pool.execute(
      `INSERT INTO admin_users (email, full_name, role, password_hash, password_salt, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [email, fullName.trim(), role, passwordHash, salt],
    );

    console.log(`\nAdministrator created successfully:`);
    console.log(`  ID:    ${result.insertId}`);
    console.log(`  Email: ${email}`);
    console.log(`  Name:  ${fullName.trim()}`);
    console.log(`  Role:  ${role}`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nCreate Admin FAILED: ${message}`);
  process.exitCode = 1;
});
