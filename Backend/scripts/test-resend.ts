import { sendOtpEmail } from "../src/integrations/email/email.service";

async function main() {
  const recipient = process.argv[2];

  if (!recipient) {
    throw new Error("Please provide a recipient email address");
  }

  try {
    const result = await sendOtpEmail(recipient, "123456");

    console.log("Email sent successfully!");
    console.log("Resend response:", result);
  } catch (error) {
    console.error("Email delivery failed:", error);
    process.exitCode = 1;
  }
}

main();