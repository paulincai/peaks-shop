import connectDB from "lib/mongodb";
import PosUnlockAttempt from "models/PosUnlockAttempt.model";

// Failed attempts allowed before the verifier starts locking out. A 4-digit PIN
// has only 10,000 combinations, so this is deliberately small.
export const MAX_PIN_ATTEMPTS = 5;

const BASE_LOCKOUT_MS = 5 * 60 * 1000;
const MAX_LOCKOUT_MS = 60 * 60 * 1000;

export async function getUnlockLock(key) {
  if (!key) return { locked: false, retryAfterMs: 0 };

  await connectDB();

  const doc = await PosUnlockAttempt.findOne({ key }).lean();
  const retryAfterMs = doc?.lockedUntil
    ? new Date(doc.lockedUntil).getTime() - Date.now()
    : 0;

  return retryAfterMs > 0
    ? { locked: true, retryAfterMs }
    : { locked: false, retryAfterMs: 0 };
}

export async function recordFailedUnlock(key) {
  await connectDB();

  const now = new Date();
  const doc = await PosUnlockAttempt.findOneAndUpdate(
    { key },
    { $inc: { failures: 1 }, $set: { lastFailureAt: now } },
    {
      returnDocument: "after",
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    },
  ).lean();

  const failures = Number(doc?.failures) || 1;

  if (failures < MAX_PIN_ATTEMPTS) {
    return { locked: false, retryAfterMs: 0 };
  }

  // Escalate the lockout for repeat offenders, capped at one hour.
  const multiplier = Math.min(
    12,
    Math.max(1, Math.floor(failures / MAX_PIN_ATTEMPTS)),
  );
  const lockMs = Math.min(MAX_LOCKOUT_MS, BASE_LOCKOUT_MS * multiplier);

  await PosUnlockAttempt.updateOne(
    { key },
    { $set: { lockedUntil: new Date(now.getTime() + lockMs) } },
  );

  return { locked: true, retryAfterMs: lockMs };
}

export async function clearUnlockAttempts(key) {
  if (!key) return;

  await connectDB();
  await PosUnlockAttempt.deleteOne({ key });
}
