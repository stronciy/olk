import { ok, fail } from "@/lib/api"
import { requireAdmin } from "@/lib/auth"
import { execFile } from "child_process"
import util from "util"

const execFilePromise = util.promisify(execFile)

export const runtime = "nodejs"

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return fail(req, 404, "NOT_FOUND", "Not found", { type: "NotFoundError" })
  }
  if (!requireAdmin(req)) {
    return fail(req, 401, "UNAUTHORIZED", "Unauthorized", { type: "AuthenticationError" })
  }
  try {
    await execFilePromise("node", ["scripts/seed.js"])
    return ok(req, {}, "Database seed completed")
  } catch (error) {
    console.error("Database reset error:", error)
    return fail(req, 500, "INTERNAL_ERROR", "Database reset failed", { type: "InternalError" })
  }
}
