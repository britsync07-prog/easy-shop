import { config } from "./config.js";

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}) {
  if (config.nodeEnv !== "production") return;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.emailFrom,
      to: [input.to],
      subject: input.subject,
      text: input.text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok)
    throw new EmailDeliveryError("Password reset email could not be delivered.");
}

export async function sendPasswordResetCode(input: { to: string; code: string }) {
  return sendEmail({
    to: input.to,
    subject: "Your Easy Shop password reset code",
    text: `Your Easy Shop password reset code is ${input.code}. It expires in 10 minutes. If you did not request it, you can ignore this email.`,
  });
}
