import { Resend } from "resend";

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is missing`);
  }

  return value;
}

const apiKey = getRequiredEnv("RESEND_API_KEY");
const fromEmail = getRequiredEnv("RESEND_FROM_EMAIL");

const resend = new Resend(apiKey);

export async function sendOtpEmail(
  recipient: string,
  otp: string,
) {
  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: recipient,
    subject: "Your Explovora Password Reset OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
        <h2>Explovora Password Reset</h2>
        <p>Use the following OTP to reset your password:</p>
        <h1 style="letter-spacing: 8px;">${otp}</h1>
        <p>This OTP expires in 5 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
      </div>
    `,
  });

  if (error) {
    throw new Error(`Failed to send OTP email: ${error.message}`);
  }

  return data;
}