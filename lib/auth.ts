import type { NextRequest } from "next/server"
import { getDb } from "./db"
import crypto from "crypto"

export function generateSessionId(): string {
  return crypto.randomBytes(32).toString("hex")
}

export function hashPasswordSecure(password: string): string {
  const salt = crypto.randomBytes(16)
  const derived = crypto.scryptSync(password, salt, 64)
  return `${salt.toString("hex")}:${derived.toString("hex")}`
}

export function verifyPasswordSecure(password: string, stored: string): boolean {
  if (!stored.includes(":")) {
    const legacy = crypto.createHash("sha256").update(password).digest("hex")
    return legacy === stored
  }
  const [saltHex, hashHex] = stored.split(":")
  const salt = Buffer.from(saltHex, "hex")
  const derived = crypto.scryptSync(password, salt, 64).toString("hex")
  return crypto.timingSafeEqual(Buffer.from(derived, "hex"), Buffer.from(hashHex, "hex"))
}

export async function getUserIdFromSession(request: NextRequest): Promise<number | null> {
  const sessionId = request.cookies.get("sessionId")?.value

  if (!sessionId) {
    return null
  }

  const db = getDb()
  const session = db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE id = ?")
    .get(sessionId) as { user_id: number; expires_at: string } | undefined

  if (!session || new Date(session.expires_at) < new Date()) {
    return null
  }

  return session.user_id
}
