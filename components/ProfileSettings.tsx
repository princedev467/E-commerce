"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";
const labelClass = "block text-sm font-medium text-slate-700";
const buttonClass =
  "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60";

interface FormState {
  error: string | null;
  success: string | null;
  busy: boolean;
}

const idle: FormState = { error: null, success: null, busy: false };

function Status({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        {state.success}
      </p>
    );
  }
  return null;
}

/** PATCH JSON and return the server's error message, or null on success. */
async function patchJson(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error ?? "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

/**
 * Editable profile on /account: name + email (email change asks for
 * the current password) and a separate change-password form. Works
 * for every role; the server scopes both updates to the session user.
 */
export default function ProfileSettings({
  initialName,
  initialEmail,
}: {
  initialName: string;
  initialEmail: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [savedName, setSavedName] = useState(initialName);
  const [savedEmail, setSavedEmail] = useState(initialEmail);
  const [emailPassword, setEmailPassword] = useState("");
  const [profileState, setProfileState] = useState<FormState>(idle);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordState, setPasswordState] = useState<FormState>(idle);

  const emailChanged = email.trim().toLowerCase() !== savedEmail.toLowerCase();
  const profileDirty = emailChanged || name.trim() !== savedName;

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setProfileState({ ...idle, busy: true });
    const error = await patchJson("/api/account/profile", {
      name: name.trim(),
      email: email.trim(),
      currentPassword: emailChanged ? emailPassword : "",
    });
    if (error) {
      setProfileState({ error, success: null, busy: false });
      return;
    }
    setSavedName(name.trim());
    setSavedEmail(email.trim().toLowerCase());
    setEmailPassword("");
    setProfileState({
      error: null,
      success: emailChanged
        ? "Profile saved. Sign in with your new email next time."
        : "Profile saved.",
      busy: false,
    });
    // Refresh so the header shows the new name straight away.
    router.refresh();
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordState({
        error: "New passwords do not match",
        success: null,
        busy: false,
      });
      return;
    }
    setPasswordState({ ...idle, busy: true });
    const error = await patchJson("/api/account/password", {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (error) {
      setPasswordState({ error, success: null, busy: false });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordState({
      error: null,
      success: "Password changed. You stay signed in on this device.",
      busy: false,
    });
  }

  return (
    <div className="space-y-5">
      <section
        id="settings"
        className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-slate-900">Profile details</h2>
        <form onSubmit={handleProfileSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="profile-name" className={labelClass}>
              Name
            </label>
            <input
              id="profile-name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="profile-email" className={labelClass}>
              Email
            </label>
            <input
              id="profile-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} mt-1`}
            />
            <p className="mt-1 text-xs text-slate-500">
              This is the email you sign in with.
            </p>
          </div>
          {emailChanged && (
            <div>
              <label htmlFor="profile-current-password" className={labelClass}>
                Current password
              </label>
              <input
                id="profile-current-password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="Required to change your email"
              />
            </div>
          )}
          <Status state={profileState} />
          <button
            type="submit"
            disabled={profileState.busy || !profileDirty}
            className={buttonClass}
          >
            {profileState.busy ? "Saving…" : "Save profile"}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Change password</h2>
        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="current-password" className={labelClass}>
              Current password
            </label>
            <input
              id="current-password"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-password" className={labelClass}>
                New password
              </label>
              <input
                id="new-password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={100}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className={labelClass}>
                Confirm new password
              </label>
              <input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={100}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="Repeat the new password"
              />
            </div>
          </div>
          <Status state={passwordState} />
          <button type="submit" disabled={passwordState.busy} className={buttonClass}>
            {passwordState.busy ? "Changing…" : "Change password"}
          </button>
          <p className="text-xs text-slate-500">
            Other devices stay signed in until their session expires.
          </p>
        </form>
      </section>
    </div>
  );
}
