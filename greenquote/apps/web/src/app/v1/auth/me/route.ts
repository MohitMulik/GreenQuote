import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/server/db";
import { requireAuth, errorResponse } from "@/server/auth/session";
import { UserModel } from "@/server/modules/auth/user.model";

/** Returns the signed-in user's profile (no secrets). Homeowner sessions return their quote scope. */
export async function GET(req: NextRequest) {
  try {
    const session = requireAuth(req);
    if (session.role === "homeowner") {
      return NextResponse.json({ user: { id: session.userId, role: session.role, quoteId: session.quoteId } });
    }

    await connectDb();
    const user = await UserModel.findById(session.userId)
      .select("fullName email role contractorId status")
      .lean<{ _id: unknown; fullName: string; email: string; role: string; contractorId?: string; status: string }>();
    if (!user || user.status !== "active") {
      return NextResponse.json({ code: "UNAUTHORIZED", message: "Session is no longer valid." }, { status: 401 });
    }

    return NextResponse.json({
      user: {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        contractorId: user.contractorId,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
