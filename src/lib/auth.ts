import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { execute, query } from "@/lib/db";
import {
  generateSessionToken,
  hashSessionToken,
  verifyPassword,
} from "@/lib/auth-crypto.mjs";

export const ADMIN_SESSION_COOKIE = "canbroad_admin_session";
export const SUPER_ADMIN_ROLE = "super_admin" as const;
const SESSION_TTL_HOURS = 12;

export interface AuthenticatedAdmin {
  sessionId: number;
  adminId: number;
  email: string;
  fullName: string;
  role: typeof SUPER_ADMIN_ROLE;
}

export class AdminAuthError extends Error {
  status: number;
  constructor(message = "Unauthorized", status = 401) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

interface AdminUserRow extends RowDataPacket {
  id: number;
  email: string;
  full_name: string;
  role: string;
  password_hash: string;
  password_salt: string;
  is_active: number;
}

interface SessionLookupRow extends RowDataPacket {
  session_id: number;
  admin_user_id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: number;
  expires_at: Date | string;
  revoked_at: Date | string | null;
}

// Sliding window login failure tracker (per IP + normalized email)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILURES = 5;

function getThrottleKeys(ip: string | null, email: string): string[] {
  const keys = [`email:${email.toLowerCase()}`];
  if (ip) keys.push(`ip:${ip}`);
  return keys;
}

export function isLoginRateLimited(ip: string | null, email: string): boolean {
  const now = Date.now();
  for (const key of getThrottleKeys(ip, email)) {
    const entry = loginAttempts.get(key);
    if (entry && entry.resetAt > now && entry.count >= MAX_LOGIN_FAILURES) {
      return true;
    }
  }
  return false;
}

function recordLoginFailure(ip: string | null, email: string): void {
  const now = Date.now();
  if (loginAttempts.size > 1000) {
    for (const [k, v] of loginAttempts.entries()) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }
  for (const key of getThrottleKeys(ip, email)) {
    const existing = loginAttempts.get(key);
    if (!existing || existing.resetAt <= now) {
      loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    } else {
      existing.count += 1;
    }
  }
}

function clearLoginFailures(ip: string | null, email: string): void {
  for (const key of getThrottleKeys(ip, email)) {
    loginAttempts.delete(key);
  }
}

export async function getRequestClientInfo(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  const realIp = hdrs.get("x-real-ip")?.trim() || null;
  const ipAddress = forwarded ? forwarded.split(",")[0]?.trim() || realIp : realIp;
  const userAgent = hdrs.get("user-agent")?.slice(0, 500) || null;
  return {
    ipAddress: ipAddress ? ipAddress.slice(0, 64) : null,
    userAgent,
  };
}

/**
 * Verifies Origin / Referer against Host to prevent cross-site mutation requests.
 */
export async function assertSameOriginRequest(): Promise<void> {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  if (!host) {
    throw new AdminAuthError("Missing host header.", 403);
  }
  const origin = hdrs.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        throw new AdminAuthError("Cross-origin request rejected.", 403);
      }
      return;
    } catch (err) {
      if (err instanceof AdminAuthError) throw err;
      throw new AdminAuthError("Invalid origin header.", 403);
    }
  }
  const referer = hdrs.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost !== host) {
        throw new AdminAuthError("Cross-origin referer rejected.", 403);
      }
    } catch (err) {
      if (err instanceof AdminAuthError) throw err;
      throw new AdminAuthError("Invalid referer header.", 403);
    }
  }
}

export async function authenticateAdminLogin(
  emailRaw: string,
  password: string,
): Promise<
  | { ok: true; admin: { id: number; email: string; fullName: string; role: typeof SUPER_ADMIN_ROLE } }
  | { ok: false; status: number; message: string }
> {
  const email = emailRaw.trim().toLowerCase();
  const { ipAddress, userAgent } = await getRequestClientInfo();

  if (!email || !password) {
    return { ok: false, status: 400, message: "Email and password are required." };
  }

  if (isLoginRateLimited(ipAddress, email)) {
    return {
      ok: false,
      status: 429,
      message: "Too many failed login attempts. Please wait 15 minutes and try again.",
    };
  }

  const users = await query<AdminUserRow[]>(
    `SELECT id, email, full_name, role, password_hash, password_salt, is_active
     FROM admin_users
     WHERE email = ?
     LIMIT 1`,
    [email],
  );

  if (users.length === 0) {
    // Perform dummy scrypt check so timing matches existing-user rejections
    verifyPassword(password, "00".repeat(64), "00".repeat(32));
    recordLoginFailure(ipAddress, email);
    return { ok: false, status: 401, message: "Invalid email or password." };
  }

  const user = users[0];
  if (!user.is_active) {
    recordLoginFailure(ipAddress, email);
    return {
      ok: false,
      status: 403,
      message: "This administrator account has been deactivated.",
    };
  }

  const valid = verifyPassword(password, user.password_hash, user.password_salt);
  if (!valid) {
    recordLoginFailure(ipAddress, email);
    return { ok: false, status: 401, message: "Invalid email or password." };
  }

  if (user.role !== SUPER_ADMIN_ROLE) {
    recordLoginFailure(ipAddress, email);
    return {
      ok: false,
      status: 403,
      message: "This account does not have super_admin access.",
    };
  }

  clearLoginFailures(ipAddress, email);

  // Create session token and store only its SHA-256 hash in MySQL
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await execute(
    `INSERT INTO admin_sessions (admin_user_id, token_hash, ip_address, user_agent, expires_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [user.id, tokenHash, ipAddress, userAgent, expiresAt],
  );

  await execute("UPDATE admin_users SET last_login_at = NOW() WHERE id = ?", [user.id]);

  const cookieStore = await cookies();
  cookieStore.set({
    name: ADMIN_SESSION_COOKIE,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return {
    ok: true,
    admin: {
      id: Number(user.id),
      email: user.email,
      fullName: user.full_name,
      role: SUPER_ADMIN_ROLE,
    },
  };
}

const getAdminSessionUncached = async (): Promise<AuthenticatedAdmin | null> => {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken || rawToken.length < 20) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const rows = await query<SessionLookupRow[]>(
    `SELECT s.id AS session_id, s.admin_user_id, s.expires_at, s.revoked_at,
            u.email, u.full_name, u.role, u.is_active
     FROM admin_sessions s
     INNER JOIN admin_users u ON u.id = s.admin_user_id
     WHERE s.token_hash = ?
       AND s.revoked_at IS NULL
       AND s.expires_at > NOW()
       AND u.is_active = 1
       AND u.role = ?
     LIMIT 1`,
    [tokenHash, SUPER_ADMIN_ROLE],
  );

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0];
  return {
    sessionId: Number(row.session_id),
    adminId: Number(row.admin_user_id),
    email: row.email,
    fullName: row.full_name,
    role: SUPER_ADMIN_ROLE,
  };
};

// Deduplicate session lookups within a single server render (e.g. admin layout + child page).
export const getAdminSession = cache(getAdminSessionUncached);

/**
 * Use inside Server Component admin pages & layouts. Redirects to /admin/login if unauthenticated.
 */
export async function requireAdmin(): Promise<AuthenticatedAdmin> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

/**
 * Use inside Server Actions and protected Admin API route handlers.
 * Enforces both authenticated active session and same-origin verification.
 */
export async function requireAdminAction(): Promise<AuthenticatedAdmin> {
  await assertSameOriginRequest();
  const session = await getAdminSession();
  if (!session) {
    throw new AdminAuthError("Administrator authentication required.", 401);
  }
  return session;
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await execute(
      "UPDATE admin_sessions SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL",
      [tokenHash],
    );
  }

  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
