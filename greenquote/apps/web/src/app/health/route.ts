import { NextRequest } from "next/server";
import { healthHandler } from "@/server/health";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  return healthHandler(req);
}
