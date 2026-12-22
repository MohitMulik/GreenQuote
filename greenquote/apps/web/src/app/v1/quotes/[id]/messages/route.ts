import { NextRequest } from "next/server";
import { z } from "zod";
import { safeText } from "@greenquote/shared";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse, type AuthUser } from "@/server/auth/session";
import { QuoteModel } from "@/server/modules/quotes/quote.model";
import { AppError } from "@/server/lib/errors";
import { prefixedId } from "@/server/lib/ids";

const CreateMessageSchema = z.object({
  body: safeText(1, 1000).transform((s) => s.trim()),
});

function assertCanAccessQuoteMessages(
  quote: { _id: unknown; contractorId: string },
  user: AuthUser
): void {
  if (user.role === "operations") return;
  if (user.role === "homeowner" && user.quoteId === String(quote._id)) return;
  if (
    (user.role === "contractor_owner" || user.role === "contractor_advisor") &&
    user.contractorId === quote.contractorId
  ) {
    return;
  }
  throw new AppError(403, "FORBIDDEN", "You are not authorized to access messages for this quote.");
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(req, [
      "contractor_owner",
      "contractor_advisor",
      "homeowner",
      "operations",
    ]);
    const { id } = await params;
    await connectDatabase();

    const quote = await QuoteModel.findById(id).select("_id contractorId messages").lean();
    if (!quote) {
      throw new AppError(404, "QUOTE_NOT_FOUND", "Quote not found.");
    }
    assertCanAccessQuoteMessages(quote, user);

    return jsonResponse({ messages: quote.messages ?? [] });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(req, [
      "contractor_owner",
      "contractor_advisor",
      "homeowner",
      "operations",
    ]);
    const { id } = await params;
    const { body } = CreateMessageSchema.parse(await req.json());
    if (!body) {
      throw new AppError(400, "VALIDATION_ERROR", "Message cannot be empty.");
    }

    await connectDatabase();
    const quote = await QuoteModel.findById(id);
    if (!quote) {
      throw new AppError(404, "QUOTE_NOT_FOUND", "Quote not found.");
    }
    assertCanAccessQuoteMessages(quote, user);

    const senderRole: "homeowner" | "contractor" | "operations" =
      user.role === "homeowner"
        ? "homeowner"
        : user.role === "operations"
          ? "operations"
          : "contractor";

    const senderName =
      senderRole === "homeowner"
        ? quote.homeowner?.fullName || "Homeowner"
        : senderRole === "operations"
          ? "GreenQuote Operations"
          : "Solar Advisor";

    const message = {
      id: prefixedId("msg"),
      senderRole,
      senderName,
      body,
      createdAt: new Date(),
    };

    quote.messages = [...(quote.messages ?? []), message];
    await quote.save();

    return jsonResponse({ message, messages: quote.messages }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
