"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === "signup";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload: Record<string, string> = {
      email: String(form.get("email")),
      password: String(form.get("password")),
    };
    if (isSignup) payload.name = String(form.get("name"));

    const res = await fetch(`/api/auth/${isSignup ? "signup" : "signin"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Please try again.");
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next") ?? "/";
    window.location.href = next;
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <div className="mx-auto max-w-md py-10">
      <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSignup ? "Sign up to shop, review products and track orders." : "Sign in to continue shopping."}
        </p>
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="mt-6 space-y-4">
          {isSignup && (
            <div>
              <label htmlFor="name" className="text-sm font-medium text-slate-700">Full name</label>
              <input id="name" name="name" required minLength={2} className={`${inputClass} mt-1`} placeholder="Prince Movaliya" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="text-sm font-medium text-slate-700">Email</label>
            <input id="email" name="email" type="email" required className={`${inputClass} mt-1`} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium text-slate-700">Password</label>
            <input id="password" name="password" type="password" required minLength={isSignup ? 8 : 1} className={`${inputClass} mt-1`} placeholder={isSignup ? "At least 8 characters" : "Your password"} />
          </div>
        </div>
        <button type="submit" disabled={submitting} className="mt-6 w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300">
          {submitting ? "Please wait..." : isSignup ? "Sign up" : "Sign in"}
        </button>
        <p className="mt-4 text-center text-sm text-slate-500">
          {isSignup ? (
            <>Already have an account? <Link href="/signin" className="font-medium text-indigo-600 hover:underline">Sign in</Link></>
          ) : (
            <>New here? <Link href="/signup" className="font-medium text-indigo-600 hover:underline">Create an account</Link></>
          )}
        </p>
        {!isSignup && (
          <p className="mt-3 text-center text-xs text-slate-400">
            Demo account after seeding: demo@example.com / demo12345
          </p>
        )}
      </form>
    </div>
  );
}
