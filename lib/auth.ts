import crypto from "crypto"

function getSecret() {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || ""
  return s
}

export function createAdminSession(userId: string) {
  const secret = getSecret()
  if (!secret) {
    throw new Error("ADMIN_SECRET or ADMIN_PASSWORD must be configured")
  }
  const payload = `${userId}:${Date.now()}`
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex")
  return `${payload}.${sig}`
}

export function verifyAdminSession(token?: string) {
  if (!token) return false
  const secret = getSecret()
  if (!secret) return false
  const parts = token.split(".")
  if (parts.length !== 2) return false
  const payload = parts[0]
  const sig = parts[1]
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex")
  const sigBuf = Buffer.from(sig, "utf8")
  const expBuf = Buffer.from(expected, "utf8")
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false
  }
  const ts = Number(payload.split(":")[1] || 0)
  if (!ts) return false
  const maxAgeMs = 24 * 60 * 60 * 1000
  return Date.now() - ts < maxAgeMs
}

function isSameOrigin(req: Request): boolean {
  const method = req.method.toUpperCase()
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim().toLowerCase()
  if (!host) return true
  const origin = req.headers.get("origin")
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host
    } catch {
      return false
    }
  }
  const referer = req.headers.get("referer")
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host
    } catch {
      return false
    }
  }
  return true
}

export function requireAdmin(req: Request) {
  if (!isSameOrigin(req)) return false
  const cookie = req.headers.get("cookie") || ""
  const m = cookie.match(/(?:^|;\s*)admin_session=([^;]+)/)
  const token = m ? decodeURIComponent(m[1]) : undefined
  return verifyAdminSession(token)
}

export function getAdminUsernameFromToken(token?: string) {
  if (!token) return null
  const parts = token.split(".")
  if (parts.length !== 2) return null
  const payload = parts[0]
  const username = payload.split(":")[0] || null
  return username || null
}

export function getAdminUsername(req: Request) {
  const cookie = req.headers.get("cookie") || ""
  const m = cookie.match(/(?:^|;\s*)admin_session=([^;]+)/)
  const token = m ? decodeURIComponent(m[1]) : undefined
  return getAdminUsernameFromToken(token)
}
