import { absoluteUrl, CONTACT_EMAIL, SITE_NAME, SITE_URL } from "lib/seo/site";
import { minorToMajor } from "lib/numbers";
import { toMinorUnits } from "lib/stripe/cart";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat("en-AE", {
      style: "currency",
      currency: String(currency || "aed").toUpperCase(),
    }).format(minorToMajor(amount));
  } catch {
    return `${minorToMajor(amount).toFixed(2)} ${String(currency || "").toUpperCase()}`;
  }
}

function formatDate(value) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function getOrderReference(order) {
  return String(order?.paymentIntentId || "")
    .replace(/^pi_/, "")
    .slice(-10)
    .toUpperCase();
}

function variantLabel(item) {
  return [item.color, item.size].filter(Boolean).join(" · ");
}

export function buildOrderConfirmationEmail(order) {
  const name = String(order?.customer?.name || "").trim().split(/\s+/)[0];
  const greeting = name ? `Hi ${name},` : "Hi there,";
  const reference = getOrderReference(order);
  const items = Array.isArray(order?.items) ? order.items : [];
  const total = formatMoney(order?.amount, order?.currency);
  const confirmationUrl = order?.paymentIntentId
    ? absoluteUrl(
        `/order-confirmation?payment_intent=${encodeURIComponent(order.paymentIntentId)}`,
      )
    : SITE_URL;

  const subject = `Order confirmed · ${SITE_NAME}${reference ? ` #${reference}` : ""}`;

  const itemRows = items
    .map((item) => {
      const variant = variantLabel(item);
      const lineTotal = formatMoney(
        toMinorUnits((Number(item.price) || 0) * (Number(item.qty) || 0)),
        order?.currency,
      );

      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #ececec;">
            <div style="font-weight:600;color:#111;">${escapeHtml(item.title)}</div>
            ${variant ? `<div style="font-size:13px;color:#666;margin-top:2px;">${escapeHtml(variant)}</div>` : ""}
            <div style="font-size:13px;color:#666;margin-top:2px;">Qty ${escapeHtml(item.qty)}</div>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #ececec;text-align:right;color:#111;white-space:nowrap;">${escapeHtml(lineTotal)}</td>
        </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f6f6f4;font-family:Arial,Helvetica,sans-serif;color:#111;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f6f4;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 8px;">
                <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#888;">${escapeHtml(SITE_NAME)}</div>
                <h1 style="margin:12px 0 0;font-size:24px;line-height:1.2;color:#111;">Your order is confirmed</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 28px 0;font-size:15px;line-height:1.6;color:#333;">
                <p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
                <p style="margin:0 0 12px;">Thanks for your order. We are preparing it now and will be in touch if anything needs your attention.</p>
                <p style="margin:0 0 4px;color:#666;font-size:13px;">Order reference</p>
                <p style="margin:0 0 4px;font-weight:600;">${escapeHtml(reference || "—")}</p>
                <p style="margin:0 0 24px;color:#666;font-size:13px;">Placed ${escapeHtml(formatDate(order?.paidAt))}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  ${itemRows}
                  <tr>
                    <td style="padding:16px 0 0;font-size:15px;font-weight:600;">Total</td>
                    <td style="padding:16px 0 0;text-align:right;font-size:15px;font-weight:600;">${escapeHtml(total)}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px 28px;">
                <a href="${escapeHtml(confirmationUrl)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:11px 20px;border-radius:4px;font-size:14px;">View order status</a>
                <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#666;">
                  Questions? Email <a href="mailto:${escapeHtml(CONTACT_EMAIL)}" style="color:#111;">${escapeHtml(CONTACT_EMAIL)}</a>.
                </p>
              </td>
            </tr>
          </table>
          <p style="max-width:600px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#999;text-align:center;">
            ${escapeHtml(SITE_NAME)} · <a href="${escapeHtml(SITE_URL)}" style="color:#999;">${escapeHtml(SITE_URL)}</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textLines = [
    greeting,
    "",
    "Thanks for your order. We are preparing it now.",
    "",
    reference ? `Order reference: ${reference}` : "",
    `Placed: ${formatDate(order?.paidAt)}`,
    "",
    ...items.map((item) => {
      const variant = variantLabel(item);
      const lineTotal = formatMoney(
        toMinorUnits((Number(item.price) || 0) * (Number(item.qty) || 0)),
        order?.currency,
      );

      return `${item.qty} × ${item.title}${variant ? ` (${variant})` : ""} — ${lineTotal}`;
    }),
    "",
    `Total: ${total}`,
    "",
    `View order status: ${confirmationUrl}`,
    "",
    `Questions? Email ${CONTACT_EMAIL}.`,
    `${SITE_NAME} · ${SITE_URL}`,
  ];

  return { subject, html, text: textLines.join("\n") };
}
