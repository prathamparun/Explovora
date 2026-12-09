import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Plane } from "lucide-react";
import {
  requestPasswordReset,
  verifyPasswordResetOtp,
} from "../api/api";

export default function VerifyOtp() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email as string | undefined;

  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!email) {
      navigate("/forgot-password", { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  function handleChange(value: string, index: number) {
    const digit = value.replace(/\D/g, "").slice(-1);

    const updatedOtp = [...otp];
    updatedOtp[index] = digit;
    setOtp(updatedOtp);
    setError("");

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();

    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pasted) return;

    const updatedOtp = Array(6).fill("");

    pasted.split("").forEach((digit, index) => {
      updatedOtp[index] = digit;
    });

    setOtp(updatedOtp);
    setError("");

    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();

    const enteredOtp = otp.join("");

    if (enteredOtp.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await verifyPasswordResetOtp(email!, enteredOtp);

      navigate("/reset-password", {
        state: {
          resetToken: response.data.resetToken,
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "OTP verification failed.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (countdown > 0 || resending) return;

    setError("");
    setResending(true);

    try {
      await requestPasswordReset(email!);
      setOtp(Array(6).fill(""));
      setCountdown(60);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to resend OTP.",
      );
    } finally {
      setResending(false);
    }
  }

  if (!email) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-500">
            <Plane size={25} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Explovora
          </h1>

          <p className="mt-2 text-gray-500">
            Your journey, intelligently planned.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 p-8 shadow-sm">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
            <Mail size={23} />
          </div>

          <h2 className="text-2xl font-semibold text-gray-900">
            Verify your email
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            We've sent a 6-digit verification code to{" "}
            <span className="font-medium text-gray-800">{email}</span>.
          </p>

          <form onSubmit={handleVerify} className="mt-7">
            <label className="mb-3 block text-sm font-medium text-gray-800">
              Enter verification code
            </label>

            <div className="flex justify-between gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onPaste={handlePaste}
                  className="h-12 w-11 rounded-lg border border-gray-300 text-center text-xl font-semibold text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              ))}
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-7 w-full rounded-lg bg-blue-400 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Verifying..." : "Verify OTP"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500">
            Didn't receive the code?{" "}
            <button
              type="button"
              onClick={handleResend}
              disabled={countdown > 0 || resending}
              className="font-semibold text-blue-500 hover:text-blue-600 disabled:cursor-not-allowed disabled:text-gray-400"
            >
              {resending
                ? "Sending..."
                : countdown > 0
                  ? `Resend in ${countdown}s`
                  : "Resend OTP"}
            </button>
          </div>

          <Link
            to="/forgot-password"
            className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Change email address
          </Link>
        </div>
      </div>
    </div>
  );
}