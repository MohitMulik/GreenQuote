import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { connectDatabase } from "@/server/db";
import { config } from "@/server/config";
import { jsonResponse, errorResponse } from "@/server/auth/session";

function secretMatches(provided: string | null, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /v1/system/seed — WIPES and re-seeds the demo dataset.
 *
 * - Local development / test: always allowed.
 * - Production (Vercel / Render): only with header `x-admin-seed-key: <ADMIN_SEED_SECRET>`.
 *   If ADMIN_SEED_SECRET is not configured the endpoint is disabled.
 *
 * A fresh, empty production database does NOT need this: demo data is seeded automatically
 * on first request while DEMO_MODE is on (see server/scripts/demo-data.ts).
 */
export async function POST(req: NextRequest) {
  const allowed =
    !config.isProduction || secretMatches(req.headers.get("x-admin-seed-key"), config.adminSeedSecret);

  if (!allowed) {
    return errorResponse(
      "FORBIDDEN",
      config.adminSeedSecret
        ? "A valid x-admin-seed-key header is required to reseed the database."
        : "Database reseeding is disabled in production. Set ADMIN_SEED_SECRET to enable it.",
      403
    );
  }

  try {
    await connectDatabase();
    const { seedDatabase } = await import("@/server/scripts/seed");
    await seedDatabase(false);
    return jsonResponse({ success: true, message: "Database seeded successfully with demo users." });
  } catch (err) {
    return errorResponse(err);
  }
}
