import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { config, ConfigError } from "../config";
import { AppError } from "../lib/errors";
import { logger } from "../lib/logger";
import { ACCESS_COOKIE } from "../modules/auth/auth.cookies";

export interface AuthUser {
  userId: string;
  role: "contractor_owner" | "contractor_advisor" | "operations" | "homeowner" | "lender_user";
  contractorId?: string;
  quoteId?: string;
}

export function getAuthToken(req: NextRequest): string | null {
  const cookieToken = req.cookies.get(ACCESS_COOKIE)?.value;
  if (cookieToken) return cookieToken;

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  return null;
}

export function verifyAuthToken(token: string): AuthUser | null {
  let payload: jwt.JwtPayload | string;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (error) {
    if (error instanceof ConfigError) throw error;
    return null;
  }
  if (typeof payload === "string") return null;
  if (payload.type && payload.type !== "access") return null;
  if (typeof payload.userId !== "string" || typeof payload.role !== "string") return null;

  return {
    userId: payload.userId,
    role: payload.role as AuthUser["role"],
    contractorId: typeof payload.contractorId === "string" ? payload.contractorId : undefined,
    quoteId: typeof payload.quoteId === "string" ? payload.quoteId : undefined,
  };
}

export function getAuthUser(req: NextRequest): AuthUser | null {
  const token = getAuthToken(req);
  if (!token) return null;
  return verifyAuthToken(token);
}

export function requireAuth(req: NextRequest, allowedRoles?: string[]): AuthUser {
  const user = getAuthUser(req);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required to access this endpoint.");
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    throw new AppError(403, "FORBIDDEN", "Insufficient permissions for this operation.");
  }
  return user;
}

export function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(data, { status, headers });
}

interface ZodLikeError {
  name: string;
  issues: Array<{ path: PropertyKey[]; message: string }>;
}

function isZodError(err: unknown): err is ZodLikeError {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { name?: unknown }).name === "ZodError" &&
    Array.isArray((err as { issues?: unknown }).issues)
  );
}

/**
 * Converts any thrown value into a JSON error response.
 *  - AppError          → its own status/code
 *  - ZodError          → 400 VALIDATION_ERROR with field details (works for zod 3 and 4)
 *  - ConfigError       → 500 SERVER_MISCONFIGURED with the actionable message
 *  - malformed JSON    → 400 INVALID_JSON
 *  - anything else     → 500; the raw message is hidden in production
 */
export function errorResponse(errOrCode: unknown, message?: string, status = 500) {
  if (typeof errOrCode === "string") {
    return NextResponse.json({ code: errOrCode, message: message || errOrCode }, { status });
  }

  if (errOrCode instanceof AppError) {
    return NextResponse.json(
      { code: errOrCode.code, message: errOrCode.message, details: errOrCode.details },
      { status: errOrCode.statusCode }
    );
  }

  if (isZodError(errOrCode)) {
    const details = errOrCode.issues.map((issue) => ({
      path: issue.path.map(String).join("."),
      message: issue.message,
    }));
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: details[0]?.message ?? "Request validation failed.",
        details,
      },
      { status: 400 }
    );
  }

  if (errOrCode instanceof ConfigError) {
    logger.error({ variable: errOrCode.variable }, errOrCode.message);
    return NextResponse.json({ code: "SERVER_MISCONFIGURED", message: errOrCode.message }, { status: 500 });
  }

  if ((errOrCode as { name?: unknown })?.name === "ValidationError" && (errOrCode as { errors?: unknown }).errors) {
    // Mongoose schema validation failure: a client data problem, not a server crash.
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: (errOrCode as Error).message },
      { status: 400 }
    );
  }

  if ((errOrCode as { name?: unknown })?.name === "CastError") {
    // e.g. /v1/quotes/not-an-object-id — treat as "not found" instead of a 500.
    return NextResponse.json({ code: "NOT_FOUND", message: "Resource not found." }, { status: 404 });
  }

  if (errOrCode instanceof SyntaxError) {
    return NextResponse.json({ code: "INVALID_JSON", message: "Request body must be valid JSON." }, { status: 400 });
  }

  const legacyStatus = (errOrCode as { statusCode?: unknown })?.statusCode;
  if (typeof legacyStatus === "number" && legacyStatus >= 400 && legacyStatus < 500) {
    return NextResponse.json(
      { code: "REQUEST_FAILED", message: (errOrCode as Error).message },
      { status: legacyStatus }
    );
  }

  logger.error({ err: errOrCode }, "Unhandled API error");
  const rawMessage = errOrCode instanceof Error ? errOrCode.message : message;
  return NextResponse.json(
    {
      code: "INTERNAL_ERROR",
      message: config.isProduction ? "An unexpected error occurred. Please try again." : rawMessage || "Internal server error",
    },
    { status }
  );
}
