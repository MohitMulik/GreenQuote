import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILenderConfigDocument extends Document {
  lenderId: string;
  name: string;
  minCreditScore: number;
  maxLoanAmountMinor: number;
  allowedTerms: number[];
  baseAprPct: number;
  isActive: boolean;
  pendingChange?: {
    proposedBy: string;
    proposedByName?: string;
    proposedAt: Date;
    newBaseAprPct: number;
    newMaxLoanAmountMinor: number;
    previousValues: {
      baseAprPct: number;
      maxLoanAmountMinor: number;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const LenderConfigSchema = new Schema<ILenderConfigDocument>(
  {
    lenderId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    minCreditScore: { type: Number, required: true },
    maxLoanAmountMinor: { type: Number, required: true },
    allowedTerms: { type: [Number], default: [] },
    baseAprPct: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    pendingChange: {
      type: new Schema(
        {
          proposedBy: { type: String, required: true },
          proposedByName: { type: String },
          proposedAt: { type: Date, required: true },
          newBaseAprPct: { type: Number, required: true },
          newMaxLoanAmountMinor: { type: Number, required: true },
          previousValues: {
            baseAprPct: Number,
            maxLoanAmountMinor: Number,
          },
        },
        { _id: false }
      ),
      required: false,
    },
  },
  { timestamps: true }
);

/**
 * Lender rate-sheet configuration lives in MongoDB (not in process memory) so that the
 * four-eyes propose → approve flow works on Vercel, where consecutive requests can hit
 * different serverless instances, and survives Render restarts.
 */
export const LenderConfigModel: Model<ILenderConfigDocument> =
  (mongoose.models.LenderConfig as Model<ILenderConfigDocument>) ||
  mongoose.model<ILenderConfigDocument>("LenderConfig", LenderConfigSchema);
