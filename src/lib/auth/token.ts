// Token sesi (JWT HS256). Aman untuk Edge (dipakai middleware) → tanpa next/headers, env.ts, atau server-only.
import { SignJWT, jwtVerify } from "jose";
import type { SessionInfo } from "@/lib/schemas/dto";
import { ROLES, type Role } from "@/lib/auth/permissions";

export const SESSION_COOKIE = "perjadin_session";
export const sessionHours = (scope: SessionInfo["scope"]) => (scope === "full" ? 2 : 12);
const key = (secret: string) => new TextEncoder().encode(secret);

export async function signSession(s: SessionInfo, secret: string) {
  return new SignJWT({ role: s.role, scope: s.scope, ...(s.mustChangePassword ? { mcp: true } : {}) })
    .setProtectedHeader({ alg: "HS256" }).setSubject(s.officerId).setIssuedAt()
    .setExpirationTime(`${sessionHours(s.scope)}h`).sign(key(secret));
}

export async function verifySession(token: string, secret: string): Promise<SessionInfo | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret));
    const { role, scope, mcp } = payload as { role?: string; scope?: string; mcp?: boolean };
    if (!payload.sub || !ROLES.includes(role as Role) || (scope !== "draft" && scope !== "full")) return null;
    return { officerId: payload.sub, role: role as Role, scope, ...(mcp === true ? { mustChangePassword: true } : {}) };
  } catch { return null; }
}
