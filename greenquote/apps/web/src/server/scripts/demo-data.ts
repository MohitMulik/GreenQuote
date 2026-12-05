import mongoose from "mongoose";
import { UserModel } from "../modules/auth/user.model";
import { logger } from "../lib/logger";
import { seedDatabase } from "./seed";

const LOCK_COLLECTION = "gq_system_locks";
const LOCK_ID = "demo-seed";

/**
 * Seeds the demo accounts, equipment catalogue and the `demo-token` quote the first time the app
 * talks to an EMPTY database (fresh MongoDB Atlas cluster on Vercel or Render).
 *
 * - Never touches a database that already has users.
 * - Uses a unique lock document so that several cold-starting serverless instances cannot
 *   seed concurrently.
 */
export async function ensureDemoData(): Promise<void> {
  const userCount = await UserModel.estimatedDocumentCount();
  if (userCount > 0) return;

  const locks = mongoose.connection.collection<{ _id: string; acquiredAt: Date }>(LOCK_COLLECTION);
  try {
    await locks.insertOne({ _id: LOCK_ID, acquiredAt: new Date() });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return; // another instance is (or was) seeding
    }
    throw error;
  }

  try {
    logger.info("Empty database detected, seeding demo data");
    await seedDatabase(false);
    logger.info("Demo data seeded");
  } catch (error) {
    await locks.deleteOne({ _id: LOCK_ID }).catch(() => undefined);
    throw error;
  }
}
