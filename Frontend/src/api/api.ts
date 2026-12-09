const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api";

export interface User {
  id: string;
  name: string | null;
  email: string;
  phoneNumber: string | null;
  age: number | null;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
}
export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

export interface VerifyOtpResponse {
  success: boolean;
  message: string;
  data: {
    resetToken: string;
  };
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}
export interface UpdateProfileInput {
  name: string;
  phoneNumber: string;
  age: number;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
  };
}

export async function requestPasswordReset(email: string) {
  return apiRequest<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function verifyPasswordResetOtp(
  email: string,
  otp: string,
) {
  return apiRequest<VerifyOtpResponse>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
}

export async function resetUserPassword(
  resetToken: string,
  newPassword: string,
) {
  return apiRequest<ResetPasswordResponse>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ resetToken, newPassword }),
  });
}
export async function updateProfile(
  input: UpdateProfileInput,
) {
  return apiRequest<UpdateProfileResponse>(
    "/auth/profile",
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    true,
  );
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  authenticated = false,
): Promise<T> {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(authenticated && token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result as T;
}