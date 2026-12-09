import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  createHmac,
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "crypto";
import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { sendOtpEmail } from "../../integrations/email/email.service";
import type { UpdateProfileInput } from "./auth.validation";
import type {
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  VerifyOtpInput,
  ResetPasswordInput,
} from "./auth.validation";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, "utf8") < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes");
}

const JWT_EXPIRES_IN = "1h";
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function createToken(userId: string): string {
  return jwt.sign({}, JWT_SECRET!, {
    subject: userId,
    expiresIn: JWT_EXPIRES_IN,
    algorithm: "HS256",
  });
}

function hashOtp(otp: string): string {
  return createHmac("sha256", JWT_SECRET!)
    .update(otp)
    .digest("hex");
}

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toPublicUser(user: {
  id: string;
  email: string;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput) {
  if (Buffer.byteLength(input.password, "utf8") > 72) {
    throw new AuthError("Password is too long", 400);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
      },
    });

    return {
      user: toPublicUser(user),
      token: createToken(user.id),
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AuthError("An account with this email already exists", 409);
    }

    throw error;
  }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new AuthError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    throw new AuthError("Invalid email or password", 401);
  }

  return {
    user: toPublicUser(user),
    token: createToken(user.id),
  };
}

// Request a password-reset OTP
export async function requestPasswordReset(
  input: ForgotPasswordInput,
) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  // Do not reveal whether an account exists.
  if (!user) return;

  const existing = await prisma.passwordReset.findUnique({
    where: { userId: user.id },
  });

  const now = new Date();

  if (
    existing &&
    now.getTime() - existing.lastSentAt.getTime() <
      OTP_RESEND_COOLDOWN_MS
  ) {
    return;
  }

  const otp = randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(otp);

  await prisma.passwordReset.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      otpHash,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      lastSentAt: now,
    },
    update: {
      otpHash,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      lastSentAt: now,
      attempts: 0,
      verifiedAt: null,
      resetTokenHash: null,
      resetExpiresAt: null,
    },
  });

  try {
    await sendOtpEmail(input.email, otp);
  } catch (error) {
    await prisma.passwordReset.updateMany({
      where: {
        userId: user.id,
        otpHash,
      },
      data: {
        expiresAt: now,
      },
    });

    throw error;
  }
}

// Verify OTP and issue a temporary reset token
export async function verifyPasswordResetOtp(
  input: VerifyOtpInput,
) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (!user) {
    throw new AuthError("Invalid or expired OTP", 400);
  }

  const reset = await prisma.passwordReset.findUnique({
    where: { userId: user.id },
  });

  const now = new Date();

  if (
    !reset ||
    reset.expiresAt <= now ||
    reset.attempts >= MAX_OTP_ATTEMPTS ||
    reset.verifiedAt
  ) {
    throw new AuthError("Invalid or expired OTP", 400);
  }

  const storedHash = Buffer.from(reset.otpHash, "hex");
  const providedHash = Buffer.from(hashOtp(input.otp), "hex");

  const otpMatches =
    storedHash.length === providedHash.length &&
    timingSafeEqual(storedHash, providedHash);

  if (!otpMatches) {
    await prisma.passwordReset.updateMany({
      where: {
        id: reset.id,
        attempts: { lt: MAX_OTP_ATTEMPTS },
        verifiedAt: null,
      },
      data: {
        attempts: { increment: 1 },
      },
    });

    throw new AuthError("Invalid or expired OTP", 400);
  }

  const resetToken = randomBytes(32).toString("hex");
  const resetTokenHash = hashResetToken(resetToken);

  const result = await prisma.passwordReset.updateMany({
    where: {
      id: reset.id,
      expiresAt: { gt: now },
      attempts: { lt: MAX_OTP_ATTEMPTS },
      verifiedAt: null,
    },
    data: {
      verifiedAt: now,
      resetTokenHash,
      resetExpiresAt: new Date(
        now.getTime() + RESET_TOKEN_EXPIRY_MS,
      ),
    },
  });

  if (result.count !== 1) {
    throw new AuthError("Invalid or expired OTP", 400);
  }

  return { resetToken };
}

// Reset password using the temporary reset token
export async function resetPassword(
  input: ResetPasswordInput,
) {
  if (Buffer.byteLength(input.newPassword, "utf8") > 72) {
    throw new AuthError("Password is too long", 400);
  }

  const resetTokenHash = hashResetToken(input.resetToken);
  const now = new Date();

  const reset = await prisma.passwordReset.findFirst({
    where: {
      resetTokenHash,
      verifiedAt: { not: null },
      resetExpiresAt: { gt: now },
    },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!reset) {
    throw new AuthError("Invalid or expired reset token", 400);
  }

  const passwordHash = await bcrypt.hash(input.newPassword, 12);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: reset.userId },
      data: { passwordHash },
    });

    await tx.passwordReset.delete({
      where: { id: reset.id },
    });
  });

  return { message: "Password reset successfully" };
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      phoneNumber: input.phoneNumber,
      age: input.age,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phoneNumber: true,
      age: true,
      createdAt: true,
    },
  });

  return user;
}