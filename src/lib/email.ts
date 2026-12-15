import type { EmailMessage } from "@/lib/email-provider";

export function createAccountActivationEmail(
  recipientEmail: string,
  token: string
): EmailMessage {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is required for email links.");
  }

  const activationUrl =
    `${appUrl.replace(/\/$/, "")}/activate?token=${encodeURIComponent(token)}`;

  return {
    to: recipientEmail,
    subject: "Activate your Naya Thau account",
    html: `
      <p>Activate your Naya Thau account by using the link below.</p>
      <p><a href="${activationUrl}">Activate account</a></p>
      <p>This link expires in 24 hours.</p>
    `,
    text:
      `Activate your Naya Thau account: ${activationUrl}\n` +
      "This link expires in 24 hours.",
  };
}

export function createPasswordResetEmail(
  recipientEmail: string,
  token: string
): EmailMessage {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is required for email links.");
  }

  const resetUrl =
    `${appUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;

  return {
    to: recipientEmail,
    subject: "Reset your Naya Thau password",
    html: `
      <p>Use the link below to reset your password.</p>
      <p><a href="${resetUrl}">Reset password</a></p>
      <p>This link expires in 15 minutes.</p>
    `,
    text:
      `Reset your Naya Thau password: ${resetUrl}\n` +
      "This link expires in 15 minutes.",
  };
}

export function createEmailVerificationEmail(
  recipientEmail: string,
  token: string
): EmailMessage {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is required for email links.");
  }

  const verificationUrl =
    `${appUrl.replace(/\/$/, "")}/verify-email?token=${encodeURIComponent(token)}`;

  return {
    to: recipientEmail,
    subject: "Verify your Naya Thau email",
    html: `
      <p>Verify your email address by using the link below.</p>
      <p><a href="${verificationUrl}">Verify email</a></p>
      <p>This link expires in 24 hours.</p>
    `,
    text:
      `Verify your Naya Thau email: ${verificationUrl}\n` +
      "This link expires in 24 hours.",
  };
}

export function createNotificationEmail(
  recipientEmail: string,
  {
    title,
    message,
    link,
  }: {
    title: string;
    message: string;
    link?: string;
  }
): EmailMessage {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is required for email links.");
  }

  const linkUrl =
    link
      ? `${appUrl.replace(/\/$/, "")}${link.startsWith("/") ? link : `/${link}`}`
      : null;

  return {
    to: recipientEmail,
    subject: title,
    html: `
      <p>${message}</p>
      ${linkUrl ? `<p><a href="${linkUrl}">View details</a></p>` : ""}
    `,
    text:
      `${message}\n` +
      (linkUrl ? `View details: ${linkUrl}` : ""),
  };
}
