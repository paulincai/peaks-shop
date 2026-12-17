import nodemailer from "nodemailer";

import { CONTACT_EMAIL, SITE_NAME } from "lib/seo/site";

let cachedTransport = null;

export function isMailConfigured() {
  return Boolean(String(process.env.MAIL_URL || "").trim());
}

function parseMailUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("MAIL_URL must be a valid smtp:// or smtps:// URL");
  }

  if (url.protocol !== "smtp:" && url.protocol !== "smtps:") {
    throw new Error("MAIL_URL must use the smtp:// or smtps:// scheme");
  }

  const secure = url.protocol === "smtps:";

  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : secure ? 465 : 587,
    secure,
    auth: url.username
      ? {
          user: decodeURIComponent(url.username),
          pass: decodeURIComponent(url.password),
        }
      : undefined,
  };
}

export function getMailTransport() {
  if (cachedTransport) return cachedTransport;

  const mailUrl = String(process.env.MAIL_URL || "").trim();

  if (!mailUrl) {
    throw new Error("MAIL_URL is not configured");
  }

  cachedTransport = nodemailer.createTransport({
    ...parseMailUrl(mailUrl),
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
    connectionTimeout: 4000,
    greetingTimeout: 4000,
    socketTimeout: 8000,
  });

  return cachedTransport;
}

export function getMailFrom() {
  return (
    String(process.env.MAIL_FROM || "").trim() ||
    `"${SITE_NAME}" <${CONTACT_EMAIL}>`
  );
}

export function getMailReplyTo() {
  return String(process.env.MAIL_REPLY_TO || "").trim() || CONTACT_EMAIL;
}

export async function sendMail({ to, subject, text, html, replyTo }) {
  const transport = getMailTransport();

  return transport.sendMail({
    from: getMailFrom(),
    to,
    subject,
    text,
    html,
    replyTo: replyTo || getMailReplyTo(),
  });
}
