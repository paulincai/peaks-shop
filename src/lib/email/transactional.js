import connectDB from "lib/mongodb";
import Order from "models/Order.model";

import { buildOrderConfirmationEmail } from "./templates/order-confirmation";
import { isMailConfigured, sendMail } from "./transport";

const CLAIM_TIMEOUT_MS = 15 * 60 * 1000;

let warnedMissingMail = false;

export function isRetryableMailError(error) {
  const responseCode = Number(error?.responseCode);

  if (Number.isFinite(responseCode) && responseCode > 0) {
    return responseCode >= 400 && responseCode < 500;
  }

  return true;
}

async function claimOrder(paymentIntentId) {
  const now = new Date();
  const staleBefore = new Date(now.getTime() - CLAIM_TIMEOUT_MS);

  return Order.findOneAndUpdate(
    {
      paymentIntentId,
      status: "paid",
      confirmationEmailSentAt: null,
      $or: [
        { confirmationEmailClaimedAt: null },
        { confirmationEmailClaimedAt: { $lt: staleBefore } },
      ],
    },
    { $set: { confirmationEmailClaimedAt: now } },
    { new: true },
  ).lean();
}

async function releaseClaim(orderId) {
  await Order.updateOne(
    { _id: orderId },
    { $unset: { confirmationEmailClaimedAt: 1 } },
  );
}

export async function sendOrderConfirmationForIntent(paymentIntentId) {
  if (!paymentIntentId) return { skipped: true, reason: "missing_intent" };

  if (!isMailConfigured()) {
    if (!warnedMissingMail) {
      warnedMissingMail = true;
      console.warn(
        "[email] MAIL_URL is not configured; transactional email is disabled.",
      );
    }
    return { skipped: true, reason: "not_configured" };
  }

  await connectDB();

  const order = await claimOrder(paymentIntentId);

  if (!order) return { skipped: true, reason: "not_claimable" };

  const to = String(order.customer?.email || "").trim();

  if (!to) {
    await releaseClaim(order._id);
    return { skipped: true, reason: "no_recipient" };
  }

  try {
    const message = buildOrderConfirmationEmail(order);
    const info = await sendMail({ to, ...message });

    await Order.updateOne(
      { _id: order._id },
      {
        $set: { confirmationEmailSentAt: new Date() },
        $unset: { confirmationEmailClaimedAt: 1 },
      },
    );

    return { sent: true, messageId: info.messageId };
  } catch (error) {
    await releaseClaim(order._id).catch(() => {});
    throw error;
  }
}
