import { useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  Pencil,
  Save,
  X,
  Loader2,
  CircleUserRound,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import {
  updateProfile,
  type UpdateProfileInput,
} from "../api/api";

export default function Profile() {
  const { user, updateUser } = useAuth();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState<UpdateProfileInput>({
    name: user?.name ?? "",
    phoneNumber: user?.phoneNumber ?? "",
    age: user?.age ?? 18,
  });

  if (!user) return null;

  function handleEdit() {
    setForm({
      name: user?.name ?? "",
      phoneNumber: user?.phoneNumber ?? "",
      age: user?.age ?? 18,
    });
  
    setEditing(true);
    setError("");
    setSuccess("");
  }

  function handleCancel() {
    setEditing(false);
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const trimmedName = form.name.trim();
    const trimmedPhone = form.phoneNumber.trim();

    if (trimmedName.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!/^\+?[1-9]\d{7,14}$/.test(trimmedPhone)) {
      setError("Please enter a valid phone number with country code.");
      return;
    }

    if (!Number.isInteger(form.age) || form.age < 1 || form.age > 120) {
      setError("Please enter a valid age.");
      return;
    }

    setSaving(true);

    try {
      const response = await updateProfile({
        name: trimmedName,
        phoneNumber: trimmedPhone,
        age: form.age,
      });

      updateUser(response.data.user);

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("")
    : "U";

  const accountDate = new Date(user.createdAt).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  return (
    <AppLayout>
      <main className="mx-auto max-w-5xl px-6 py-12">
        {/* Heading */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-500">
            Account Settings
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
            My Profile
          </h1>

          <p className="mt-2 text-gray-500">
            Manage your personal information and account details.
          </p>
        </div>

        {/* Profile Card */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-8 py-10">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/30 bg-white text-3xl font-bold text-blue-600 shadow-lg">
                {initials}
              </div>

              <div className="text-center sm:text-left">
                <h2 className="text-2xl font-bold text-white">
                  {user.name || "Your Name"}
                </h2>

                <p className="mt-1 text-blue-100">
                  {user.email}
                </p>

                <span className="mt-3 inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white">
                  Explovora Member
                </span>
              </div>
            </div>
          </div>

          {/* Profile Information */}
          <div className="p-8">
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Personal Information
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Your personal details and contact information.
                </p>
              </div>

              {!editing && (
                <button
                  onClick={handleEdit}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              )}
            </div>

            {success && (
              <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
                {success}
              </div>
            )}

            {error && (
              <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {editing ? (
              <form onSubmit={handleSave}>
                <div className="grid gap-6 sm:grid-cols-2">
                  {/* Name */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                        required
                        maxLength={100}
                        className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="Enter your full name"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Email Address
                    </label>

                    <div className="relative">
                      <Mail
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        type="email"
                        value={user.email}
                        disabled
                        className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm text-gray-500"
                      />
                    </div>

                    <p className="mt-1 text-xs text-gray-400">
                      Email address cannot be changed.
                    </p>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Mobile Number
                    </label>

                    <div className="relative">
                      <Phone
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        type="tel"
                        value={form.phoneNumber}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            phoneNumber: e.target.value,
                          })
                        }
                        required
                        className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="+919876543210"
                      />
                    </div>
                  </div>

                  {/* Age */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Age
                    </label>

                    <div className="relative">
                      <CircleUserRound
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={form.age}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            age: Number(e.target.value),
                          })
                        }
                        required
                        className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        placeholder="Enter your age"
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                  >
                    <X size={16} />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2">
                  <ProfileField
                    icon={<UserRound size={19} />}
                    label="Full Name"
                    value={user.name || "Not provided"}
                  />

                  <ProfileField
                    icon={<Mail size={19} />}
                    label="Email Address"
                    value={user.email}
                  />

                  <ProfileField
                    icon={<Phone size={19} />}
                    label="Mobile Number"
                    value={user.phoneNumber || "Not provided"}
                  />

                  <ProfileField
                    icon={<CircleUserRound size={19} />}
                    label="Age"
                    value={user.age ? `${user.age} years` : "Not provided"}
                  />
                </div>

                <div className="mt-8 border-t border-gray-100 pt-6">
                  <div className="flex items-center gap-3 text-gray-500">
                    <CalendarDays size={19} className="text-blue-500" />

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider">
                        Member Since
                      </p>

                      <p className="mt-1 text-sm font-semibold text-gray-800">
                        {accountDate}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </AppLayout>
  );
}

function ProfileField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-gray-100 bg-gray-50 p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
          {label}
        </p>

        <p className="mt-2 break-words text-sm font-semibold text-gray-800">
          {value}
        </p>
      </div>
    </div>
  );
}