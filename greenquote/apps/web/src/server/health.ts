import { NextRequest, NextResponse } from "next/server";
import { configDiagnostics } from "./config";
import { databaseHealth } from "./db";

/**
 * Shared handler for GET /health and GET /v1/health.
 *
 * - Always answers 200 quickly so Render's health check never kills a healthy process
 *   just because MongoDB Atlas is momentarily slow.
 * - `?deep=1` additionally pings MongoDB and reports which environment variables are present
 *   (names only, never values) — handy when a fresh Vercel/Render deployment misbehaves.
 */
export async function healthHandler(req: NextRequest) {
  const deep = req.nextUrl.searchParams.get("deep");
  const body: Record<string, unknown> = {
    status: "healthy",
    service: "greenquote",
    timestamp: new Date().toISOString(),
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || process.env.RENDER_GIT_COMMIT?.slice(0, 7) || "local",
  };

  if (deep === "1" || deep === "true") {
    const database = await databaseHealth();
    body.database = database;
    body.config = configDiagnostics();
    if (database.status !== "connected") body.status = "degraded";
  }

  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
