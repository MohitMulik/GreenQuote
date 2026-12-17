"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button, Input } from "@greenquote/ui";
import { apiFetch, readApiError } from "@/lib/api";
import { homePathForRole, safeRedirectPath } from "@/lib/redirect";

const DEMO_PASSWORD = "Password123!";
const DEMO_ACCOUNTS = [
  { role: "Installer owner", name: "Sanjay Patel", email: "sanjay@apexhvac.com" },
  { role: "Sales advisor", name: "Rahul Sharma", email: "rahul@apexhvac.com" },
  { role: "Lender officer", name: "Meera Iyer", email: "lender@sbi.co.in" },
  { role: "Operations", name: "Ayesha Khan", email: "ayesha@greenquote.io" },
  { role: "Operations approver", name: "Vikram Rao", email: "vikram@greenquote.io" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams?.get("from");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function goHome(role: string | undefined) {
    const target = from ? safeRedirectPath(from, homePathForRole(role)) : homePathForRole(role);
    router.push(target);
    router.refresh();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mfaToken) {
        const res = await apiFetch("/v1/auth/mfa/verify", {
          method: "POST",
          body: JSON.stringify({ mfaToken, code }),
        });
        if (!res.ok) throw new Error(await readApiError(res, "That code didn't work. Check your authenticator app and try again."));
        const body = (await res.json()) as { user?: { role?: string } };
        goHome(body.user?.role);
        return;
      }

      const res = await apiFetch("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error(await readApiError(res, "Sign-in failed. Check your email and password."));
      const body = (await res.json()) as { mfaRequired?: boolean; mfaToken?: string; user?: { role?: string } };
      if (body.mfaRequired && body.mfaToken) {
        setMfaToken(body.mfaToken);
        return;
      }
      goHome(body.user?.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setLoading(false);
    }
  }

  function fillDemoAccount(accountEmail: string) {
    setEmail(accountEmail);
    setPassword(DEMO_PASSWORD);
    setMfaToken(null);
    setError(null);
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1fr_0.9fr] lg:gap-14">
      <section aria-labelledby="sign-in-title" className="w-full max-w-md">
        <h1 id="sign-in-title" className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Sign in
        </h1>
        <p className="mt-2 text-ink-soft">
          For installers, operations staff and lender partners. Homeowners open their quote from the link they received.
        </p>

        <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate={false}>
          {!mfaToken ? (
            <>
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-ink">
                  Email
                </label>
                <Input
                  id="email"
                  className="mt-1.5"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-ink">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    className="pr-12"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-muted hover:text-ink"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="mfa-code" className="block text-sm font-semibold text-ink">
                6-digit code from your authenticator app
              </label>
              <Input
                id="mfa-code"
                className="tabular mt-1.5 tracking-[0.3em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          )}

          {error ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={loading} className="h-12 w-full text-base">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Signing in…
              </>
            ) : mfaToken ? (
              "Verify code"
            ) : (
              "Sign in"
            )}
          </Button>
          {mfaToken ? (
            <button
              type="button"
              onClick={() => {
                setMfaToken(null);
                setCode("");
              }}
              className="min-h-10 w-full text-sm font-semibold text-ink-soft hover:text-ink"
            >
              Use a different account
            </button>
          ) : null}
        </form>
      </section>

      <aside aria-labelledby="demo-title" className="h-fit rounded-3xl border border-line bg-white p-5 sm:p-6">
        <h2 id="demo-title" className="font-display text-xl font-semibold text-ink">
          Demo accounts
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Every account uses the password <code className="rounded bg-mist px-1.5 py-0.5 font-semibold text-ink">{DEMO_PASSWORD}</code>.
          Tap one to fill the form.
        </p>
        <ul className="mt-4 divide-y divide-line">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                onClick={() => fillDemoAccount(account.email)}
                className="flex min-h-14 w-full items-center justify-between gap-3 py-2.5 text-left hover:text-leaf"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{account.role}</span>
                  <span className="block truncate text-sm text-ink-muted">{account.email}</span>
                </span>
                <span className="shrink-0 rounded-lg bg-leaf-light px-2.5 py-1 text-sm font-semibold text-leaf-dark">Use</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}

export default function ContractorLoginPage() {
  // useSearchParams needs a Suspense boundary so the page can still be prerendered.
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
