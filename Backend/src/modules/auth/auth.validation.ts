import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(72, "Password must not exceed 72 characters"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(1, "Password is required")
    .max(72, "Invalid credentials"),
});

// Forgot password
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .transform((email) => email.toLowerCase()),
});

// Verify OTP
export const verifyOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .transform((email) => email.toLowerCase()),

  otp: z
    .string()
    .length(6, "OTP must contain exactly 6 digits")
    .regex(/^\d{6}$/, "OTP must contain only digits"),
});

// Reset password
export const resetPasswordSchema = z.object({
  resetToken: z.string().min(32),

  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(72, "Password must not exceed 72 characters"),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),

  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, "Please provide a valid phone number"),

  age: z
    .number()
    .int()
    .min(1, "Age must be at least 1")
    .max(120, "Please provide a valid age"),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export type ForgotPasswordInput = z.infer<
  typeof forgotPasswordSchema
>;

export type VerifyOtpInput = z.infer<
  typeof verifyOtpSchema
>;

export type ResetPasswordInput = z.infer<
  typeof resetPasswordSchema
>;
