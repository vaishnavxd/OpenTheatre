"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  RxArrowRight,
  RxCheck,
  RxEyeNone,
  RxEyeOpen,
  RxLockClosed,
} from "react-icons/rx";
import { Brand } from "@/components/shared/brand";
import { Button, Checkbox, Field, Input, Select, useToast } from "@/components/ui";
import { HOSPITAL_NAME } from "@/lib/mock-data";
import { ROLE_PRESETS, setActor } from "@/lib/actor";
import type { ActorRole } from "@/types";

const DEMO_EMAIL = "a.haddad@stmartins-demo.hospital";
const DEMO_PASSWORD = "demo1234";

const highlights = [
  "Instruments, medicines, implants and milestones captured as they happen",
  "Nothing enters the record until a clinician confirms it",
  "A draft operative note ready when the case closes",
];

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [role, setRole] = useState("surgeon");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const signIn = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email address and password to continue.");
      return;
    }
    setError("");
    const actor = ROLE_PRESETS[role as ActorRole] ?? ROLE_PRESETS.surgeon;
    setActor(actor);
    toast({ title: "Signed in", description: `Demo session started as ${actor.name}.` });
    router.push("/dashboard");
  };

  return (
    <div className="grid grid-cols-1 min-h-screen bg-canvas text-ink lg:grid-cols-[1.1fr_1fr]">
      {/* Left Clinical Brand Showcase - Ninix Medical Editorial */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-inset border-r border-line px-14 py-14 lg:flex">
        <Brand onDark href="/" subtitle="Operating theatre assistant" />

        <div className="max-w-lg my-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent/15 border border-accent/30 px-3.5 py-1 mb-6">
            <span className="size-1.5 rounded-full bg-accent-ink" />
            <span className="text-xs font-medium text-accent-ink">
              Theatre console
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-display text-ink font-semibold leading-[1.15] tracking-tight">
            Every moment in theatre, on the record.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-2 font-sans">
            The assistant knows the patient and the plan, follows the procedure, answers questions out loud and writes up the case, so the team can keep their hands and attention on the patient.
          </p>
          <ul className="mt-8 space-y-3.5">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-xs leading-relaxed text-ink-2 font-sans">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ok/20 text-ok">
                  <RxCheck className="h-3 w-3" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="max-w-md border-t border-line pt-6">
          <p className="text-xs leading-relaxed text-ink-3">
            Demonstration environment with synthetic patients. No protected health information is processed or stored.
          </p>
          <p className="mt-2 text-xs font-medium text-accent">{HOSPITAL_NAME} · 5 operating rooms</p>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-canvas">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand onDark href="/" />
          </div>

          <h2 className="text-3xl font-display text-ink font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1.5 text-xs text-ink-2 font-sans">
            Use your hospital account to open the theatre console at {HOSPITAL_NAME}.
          </p>

          {/* Demo account autofill card */}
          <div className="mt-6 rounded-xl bg-surface border border-line p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-accent">
                  Demo account
                </p>
                <p className="mt-1.5 text-xs text-ink font-mono">{DEMO_EMAIL}</p>
                <p className="text-xs text-ink-2 font-mono mt-0.5">Password: {DEMO_PASSWORD}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmail(DEMO_EMAIL);
                  setPassword(DEMO_PASSWORD);
                  setError("");
                }}
                className="shrink-0 rounded-xl bg-elevated border border-line px-3 py-1.5 text-xs font-medium text-accent-ink transition-colors hover:bg-line"
              >
                Autofill
              </button>
            </div>
          </div>

          <form onSubmit={signIn} className="mt-6 space-y-4" noValidate>
            <Field label="Work email" htmlFor="email" required>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(error && !email.trim())}
                placeholder="clinician@hospital.org"
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(error && !password)}
                  className="pr-10"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-ink-3 transition-colors hover:text-ink"
                >
                  {showPassword ? (
                    <RxEyeNone className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <RxEyeOpen className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>

            <Field label="Role" htmlFor="role" hint="Sets what you can confirm and sign in this demo.">
              <Select id="role" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="surgeon">Consultant Surgeon</option>
                <option value="anaesthetist">Consultant Anaesthetist</option>
                <option value="scrub_nurse">Scrub nurse</option>
                <option value="circulating_nurse">Circulating nurse</option>
                <option value="admin">Theatre operations lead</option>
              </Select>
            </Field>

            {error && (
              <p className="rounded-xl bg-critical/15 border border-critical/35 px-3 py-2 text-xs font-medium text-critical" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 text-xs pt-1">
              <Checkbox
                checked={remember}
                onCheckedChange={(checked) => setRemember(checked)}
                label="Remember workstation"
              />
              <button
                type="button"
                className="text-xs font-medium text-accent hover:underline"
                onClick={() =>
                  toast({
                    title: "Demo account",
                    description: "No reset needed. Use the demo account shown above.",
                    tone: "info",
                  })
                }
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full h-11 text-sm font-semibold">
              Sign in
              <RxArrowRight className="h-4 w-4 ml-1.5" aria-hidden="true" />
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <span className="font-mono text-[11px] text-ink-3">or</span>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
          </div>

          <Link
            href="/dashboard"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-surface hover:bg-elevated text-xs font-semibold text-ink transition-colors border border-line"
          >
            Continue without signing in
          </Link>

          <p className="mt-8 flex items-start justify-center gap-2 text-center text-xs text-ink-3">
            <RxLockClosed className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Demo access only. Data stays in this browser.
          </p>
        </div>
      </div>
    </div>
  );
}
